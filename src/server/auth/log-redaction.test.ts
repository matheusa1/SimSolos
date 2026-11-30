import { serializeSignedCookie } from "better-call";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "@/server/db/database";
import * as schema from "@/server/db/schema";
import { createAuth } from "./create-auth";
import { createAuthRouteHandler } from "./route-handler";
import { createSessionUserReader } from "./session-user";

const BASE_URL = "http://localhost:3000";
const SECRET = "test-secret-with-enough-entropy-0123456789-abcdef";
const TOKEN = "leakcheck-session-token-0123456789";
const RESET_TOKEN = "leakcheck-reset-token-0123456789";
const EMAIL = "leak.check@teste.local";
const PASSWORD = "LeakCheckSenha123";
const SECRETS = [TOKEN, RESET_TOKEN, EMAIL, PASSWORD];
const SQL_MARKERS = ["params:", "select ", "insert ", "update ", "delete ", "Failed query"];
const CONSOLE_METHODS = ["log", "info", "warn", "error", "debug", "trace"] as const;

/** A port nothing listens on: every query fails with ECONNREFUSED, like a database that is down. */
function createUnavailableDatabase() {
  const pool = new Pool({ connectionString: "postgres://user:pass@127.0.0.1:1/none", connectionTimeoutMillis: 500 });
  return { db: drizzle({ client: pool, schema }) as unknown as Database, pool };
}

function serialize(value: unknown): string {
  if (value instanceof Error) return `${value.name} ${value.message} ${value.stack} ${serialize(value.cause)}`;
  if (typeof value === "object" && value !== null) return JSON.stringify(value, Object.getOwnPropertyNames(value));
  return String(value);
}

const lines: string[] = [];
const capture = (...args: unknown[]) => void lines.push(args.map(serialize).join(" "));

function setup() {
  const { db, pool } = createUnavailableDatabase();
  const email = { sendAccountConfirmationEmail: async () => {}, sendPasswordResetEmail: async () => {} };
  const auth = createAuth({ db, email, config: { secret: SECRET, baseURL: BASE_URL }, runInBackground: () => {} });
  const handle = createAuthRouteHandler(() => auth.handler, { error: capture });
  const readSessionUser = createSessionUserReader(() => (headers) => auth.api.getSession({ headers }), {
    error: capture,
  });
  return { handle, readSessionUser, pool };
}

async function sessionCookie(): Promise<string> {
  return (await serializeSignedCookie("better-auth.session_token", TOKEN, SECRET)).split(";")[0]!;
}

function post(path: string, body: unknown): Request {
  const headers = { "content-type": "application/json", origin: BASE_URL };
  return new Request(`${BASE_URL}/api/auth${path}`, { method: "POST", headers, body: JSON.stringify(body) });
}

function expectNoSensitiveLog() {
  expect(lines.length).toBeGreaterThan(0);
  for (const line of lines) {
    for (const secret of SECRETS) expect(line).not.toContain(secret);
    for (const marker of SQL_MARKERS) expect(line.toLowerCase()).not.toContain(marker.toLowerCase());
  }
}

describe("logs while the database is unavailable", { timeout: 20_000 }, () => {
  let harness: ReturnType<typeof setup>;

  beforeAll(() => {
    harness = setup();
  });

  afterAll(() => harness.pool.end());

  afterEach(() => {
    lines.length = 0;
    vi.restoreAllMocks();
  });

  function spyOnConsole() {
    for (const method of CONSOLE_METHODS) vi.spyOn(console, method).mockImplementation(capture);
  }

  it("never logs the session token nor the failing query on get-session", async () => {
    spyOnConsole();
    const headers = { cookie: await sessionCookie() };
    const response = await harness.handle(new Request(`${BASE_URL}/api/auth/get-session`, { headers }));
    expect(response.status).toBe(503);
    expectNoSensitiveLog();
  });

  it("never logs the session token nor the failing query on the server session lookup", async () => {
    spyOnConsole();
    const result = await harness.readSessionUser(new Headers({ cookie: await sessionCookie() }));
    expect(result).toEqual({ status: "unavailable" });
    expectNoSensitiveLog();
  });

  it("never logs the e-mail nor the password on sign-in", async () => {
    spyOnConsole();
    const response = await harness.handle(post("/sign-in/email", { email: EMAIL, password: PASSWORD }));
    expect(response.status).toBe(503);
    expectNoSensitiveLog();
  });

  it("never logs the e-mail on a password reset request", async () => {
    spyOnConsole();
    await harness.handle(post("/request-password-reset", { email: EMAIL }));
    expectNoSensitiveLog();
  });

  it("never logs the reset token nor the new password on reset", async () => {
    spyOnConsole();
    await harness.handle(post("/reset-password", { token: RESET_TOKEN, newPassword: PASSWORD }));
    expectNoSensitiveLog();
  });
});
