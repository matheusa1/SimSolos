import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TEST_DATABASE_TIMEOUT_MS } from "@/server/db/testing/test-database";
import { account, user } from "@/server/db/schema";
import { MAX_NAME_LENGTH } from "@/lib/auth-rules";
import {
  createAuthHarness,
  createConfirmedAccount,
  lastEmailTo,
  sessionCookieOf,
  signIn,
  signUp,
  type AuthHarness,
} from "./testing/auth-harness";

const ANA = { name: "Ana", email: "ana@teste.local", password: "SenhaForte123" };
const CARLA = { name: "Carla", email: "carla@teste.local", password: "SenhaForte123" };

/** Structure of a JSON value: keys and primitive types, without the values. */
function shapeOf(value: unknown): unknown {
  if (value === null || typeof value !== "object") return value === null ? "null" : typeof value;
  return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shapeOf(inner)]).sort());
}

async function findUser(harness: AuthHarness, email: string) {
  const [row] = await harness.db.select().from(user).where(eq(user.email, email));
  return row;
}

describe("CT18: POST /api/auth/sign-up/email and /api/auth/sign-in/email", () => {
  let harness: AuthHarness;

  beforeAll(async () => {
    harness = await createAuthHarness();
    await createConfirmedAccount(harness, ANA.name, ANA.email, ANA.password);
    await signUp(harness, CARLA.name, CARLA.email, CARLA.password);
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => harness.close());

  it("CA04 step 1: signs up a new e-mail without opening a session and sends the confirmation link", async () => {
    const response = await signUp(harness, "Bruno", "bruno@teste.local", "SenhaForte123");
    expect(response.status).toBe(200);
    expect(sessionCookieOf(response)).toBeUndefined();
    expect((await response.json()).token).toBeNull();
    expect(lastEmailTo(harness, "bruno@teste.local", "accountConfirmation").url).toContain(
      "/api/auth/verify-email?token=",
    );
    expect((await findUser(harness, "bruno@teste.local"))?.emailVerified).toBe(false);
  });

  it("CA05 step 2: rejects a password shorter than 8 characters and creates nothing", async () => {
    const response = await signUp(harness, "Davi", "davi@teste.local", "1234567");
    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe("PASSWORD_TOO_SHORT");
    expect(await findUser(harness, "davi@teste.local")).toBeUndefined();
  });

  it("CA05: accepts a password with exactly 8 characters", async () => {
    expect((await signUp(harness, "Eva", "eva@teste.local", "12345678")).status).toBe(200);
  });

  it("CA05: rejects a malformed e-mail", async () => {
    const response = await signUp(harness, "Fabio", "ana@", "SenhaForte123");
    expect(response.status).toBe(400);
  });

  it("CA05: rejects a blank name or a name above the limit and creates nothing", async () => {
    for (const name of ["", "   ", "a".repeat(MAX_NAME_LENGTH + 1)]) {
      const response = await signUp(harness, name, "gil@teste.local", "SenhaForte123");
      expect(response.status).toBe(400);
      expect((await response.json()).code).toBe("INVALID_NAME");
    }
    expect(await findUser(harness, "gil@teste.local")).toBeUndefined();
  });

  it("CA05 step 3: answers an existing e-mail with the same response shape and leaves the account untouched", async () => {
    const [before] = await harness.db.select().from(account);
    const fresh = await signUp(harness, "Hugo", "hugo@teste.local", "SenhaForte123");
    const sentBefore = harness.outbox.filter((email) => email.to === ANA.email).length;
    const existing = await signUp(harness, "Outra Ana", ANA.email, "OutraSenha999");
    expect(existing.status).toBe(fresh.status);
    expect(harness.outbox.filter((email) => email.to === ANA.email)).toHaveLength(sentBefore);
    expect(sessionCookieOf(existing)).toBeUndefined();
    expect(shapeOf(await existing.json())).toEqual(shapeOf(await fresh.json()));
    expect((await findUser(harness, ANA.email))?.name).toBe(ANA.name);
    const [after] = await harness.db.select().from(account).where(eq(account.id, before!.id));
    expect(after?.password).toBe(before?.password);
  });

  it("CA05: keeps only the original password after a sign-up with an existing e-mail", async () => {
    expect((await signIn(harness, ANA.email, "OutraSenha999")).status).toBe(401);
    expect((await signIn(harness, ANA.email, ANA.password)).status).toBe(200);
  });

  it("CA07 step 4: signs in a confirmed account with a session cookie identifying the user", async () => {
    const response = await signIn(harness, ANA.email, ANA.password);
    expect(response.status).toBe(200);
    const cookie = sessionCookieOf(response);
    expect(cookie).toBeDefined();
    const result = await harness.readSessionUser(new Headers({ cookie: cookie! }));
    expect(result).toEqual({ status: "registered", user: { id: expect.any(String), name: ANA.name, email: ANA.email } });
  });

  it("CA07 step 5: answers a wrong password and an unknown e-mail with the same status and message", async () => {
    const wrongPassword = await signIn(harness, ANA.email, "errada123");
    const unknownEmail = await signIn(harness, "x@teste.local", "errada123");
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(wrongPassword.status);
    const body = await wrongPassword.json();
    expect(body.code).toBe("INVALID_EMAIL_OR_PASSWORD");
    expect(await unknownEmail.json()).toEqual(body);
  });

  it("CA07 step 6: denies an unconfirmed account without session and resends the confirmation", async () => {
    const sentBefore = harness.outbox.length;
    const response = await signIn(harness, CARLA.email, CARLA.password);
    expect(response.status).toBe(403);
    expect((await response.json()).code).toBe("EMAIL_NOT_VERIFIED");
    expect(sessionCookieOf(response)).toBeUndefined();
    expect(harness.outbox.length).toBe(sentBefore + 1);
    expect(lastEmailTo(harness, CARLA.email, "accountConfirmation")).toBeDefined();
  });
});
