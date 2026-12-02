import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TEST_DATABASE_TIMEOUT_MS } from "@/server/db/testing/test-database";
import { user } from "@/server/db/schema";
import {
  authPathOf,
  createAuthHarness,
  createConfirmedAccount,
  getAuth,
  isSuccessfulVerification,
  lastEmailTo,
  postAuth,
  sessionCookieOf,
  signIn,
  signUp,
  type AuthHarness,
} from "./testing/auth-harness";

const ANA = { name: "Ana", email: "ana@teste.local", password: "SenhaForte123" };

async function openSession(harness: AuthHarness, email: string, password: string): Promise<string> {
  const cookie = sessionCookieOf(await signIn(harness, email, password));
  if (!cookie) throw new Error(`could not sign in ${email}`);
  return cookie;
}

async function sessionBody(harness: AuthHarness, cookie: string) {
  return (await getAuth(harness, "/get-session", { cookie })).json();
}

async function requestReset(harness: AuthHarness, email: string) {
  return postAuth(harness, "/request-password-reset", { email, redirectTo: "/reset-password" });
}

function resetTokenOf(harness: AuthHarness, email: string): string {
  const { pathname } = new URL(lastEmailTo(harness, email, "passwordReset").url);
  return pathname.split("/").at(-1)!;
}

async function isVerified(harness: AuthHarness, email: string) {
  const [row] = await harness.db.select().from(user).where(eq(user.email, email));
  return row?.emailVerified;
}

describe("CT19: POST /api/auth/sign-out, GET /api/auth/verify-email and password reset", () => {
  let harness: AuthHarness;

  beforeAll(async () => {
    harness = await createAuthHarness();
    await createConfirmedAccount(harness, ANA.name, ANA.email, ANA.password);
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => harness.close());

  it("CA08 step 1: signs out and the next session lookup no longer returns the user", async () => {
    const cookie = await openSession(harness, ANA.email, ANA.password);
    expect((await sessionBody(harness, cookie))?.user.email).toBe(ANA.email);
    const response = await postAuth(harness, "/sign-out", {}, { cookie });
    expect(response.status).toBe(200);
    expect(await sessionBody(harness, cookie)).toBeNull();
    expect(await harness.readSessionUser(new Headers({ cookie }))).toEqual({ status: "guest" });
  });

  it("CA06 step 2: rejects an invalid confirmation token and confirms nothing", async () => {
    await signUp(harness, "Bia", "bia@teste.local", "SenhaForte123");
    const valid = authPathOf(lastEmailTo(harness, "bia@teste.local", "accountConfirmation").url);
    const response = await getAuth(harness, valid.replace("token=", "token=x"));
    expect(isSuccessfulVerification(response)).toBe(false);
    expect(response.headers.get("location")).toContain("error=INVALID_TOKEN");
    expect(await isVerified(harness, "bia@teste.local")).toBe(false);
  });

  it("CA06: answers 401 INVALID_TOKEN when the confirmation link has no callback URL", async () => {
    const response = await getAuth(harness, "/verify-email?token=not-a-token");
    expect(response.status).toBe(401);
    expect((await response.json()).code).toBe("INVALID_TOKEN");
  });

  it("CA06: confirms the e-mail with the valid link and opens a session", async () => {
    const link = authPathOf(lastEmailTo(harness, "bia@teste.local", "accountConfirmation").url);
    const response = await getAuth(harness, link);
    expect(isSuccessfulVerification(response)).toBe(true);
    expect(sessionCookieOf(response)).toBeDefined();
    expect(await isVerified(harness, "bia@teste.local")).toBe(true);
  });

  it("CA09 step 3: answers the reset request identically for existing and unknown e-mails", async () => {
    const sentBefore = harness.outbox.length;
    const existing = await requestReset(harness, ANA.email);
    const unknown = await requestReset(harness, "x@teste.local");
    expect(unknown.status).toBe(existing.status);
    expect(await unknown.json()).toEqual(await existing.json());
    expect(harness.outbox.slice(sentBefore).map(({ to, kind }) => ({ to, kind }))).toEqual([
      { to: ANA.email, kind: "passwordReset" },
    ]);
  });

  it("CA09 step 4: rejects an invalid reset token and keeps the old password", async () => {
    const response = await postAuth(harness, "/reset-password", { token: "invalid", newPassword: "NovaSenha456" });
    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe("INVALID_TOKEN");
    expect((await signIn(harness, ANA.email, ANA.password)).status).toBe(200);
  });

  it("CA09: rejects a short new password and keeps the old one", async () => {
    await requestReset(harness, ANA.email);
    const response = await postAuth(harness, "/reset-password", {
      token: resetTokenOf(harness, ANA.email),
      newPassword: "1234567",
    });
    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe("PASSWORD_TOO_SHORT");
    expect((await signIn(harness, ANA.email, ANA.password)).status).toBe(200);
  });

  it("CA09: resets the password once, revokes open sessions and refuses the reused link", async () => {
    const otherBrowser = await openSession(harness, ANA.email, ANA.password);
    await requestReset(harness, ANA.email);
    const token = resetTokenOf(harness, ANA.email);
    const reset = await postAuth(harness, "/reset-password", { token, newPassword: "NovaSenha456" });
    expect(reset.status).toBe(200);
    expect(await sessionBody(harness, otherBrowser)).toBeNull();
    const reused = await postAuth(harness, "/reset-password", { token, newPassword: "OutraSenha789" });
    expect(reused.status).toBe(400);
    expect((await reused.json()).code).toBe("INVALID_TOKEN");
    expect((await signIn(harness, ANA.email, ANA.password)).status).toBe(401);
    expect((await signIn(harness, ANA.email, "NovaSenha456")).status).toBe(200);
  });
});
