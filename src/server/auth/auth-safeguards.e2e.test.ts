import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TEST_DATABASE_TIMEOUT_MS } from "@/server/db/testing/test-database";
import { user } from "@/server/db/schema";
import { AUTH_UNAVAILABLE_CODE } from "./route-handler";
import {
  createAuthHarness,
  createConfirmedAccount,
  postAuth,
  sessionCookieOf,
  signIn,
  signUp,
  type AuthHarness,
} from "./testing/auth-harness";

const ANA = { name: "Ana", email: "ana@teste.local", password: "SenhaForte123" };

async function anonymousUsers(harness: AuthHarness) {
  return harness.db.select().from(user).where(eq(user.isAnonymous, true));
}

describe("auth safeguards", () => {
  let harness: AuthHarness;

  beforeAll(async () => {
    harness = await createAuthHarness();
    await createConfirmedAccount(harness, ANA.name, ANA.email, ANA.password);
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => harness.close());

  describe("e-mail delivery never delays the response (account enumeration)", () => {
    it("hands the sign-up confirmation to the background while delivery is still pending", async () => {
      const queued = harness.background.length;
      expect((await signUp(harness, "Caio", "caio@teste.local", "SenhaForte123")).status).toBe(200);
      expect(harness.background.length).toBeGreaterThan(queued);
    });

    it("CA07: resends the confirmation on request without waiting for delivery", async () => {
      const queued = harness.background.length;
      const response = await postAuth(harness, "/send-verification-email", { email: "caio@teste.local" });
      expect(response.status).toBe(200);
      expect(harness.background.length).toBeGreaterThan(queued);
    });

    it("hands the password reset e-mail to the background while delivery is still pending", async () => {
      const queued = harness.background.length;
      const response = await postAuth(harness, "/request-password-reset", { email: ANA.email });
      expect(response.status).toBe(200);
      expect(harness.background.length).toBeGreaterThan(queued);
    });
  });

  describe("CA01: anonymous session", () => {
    it("opens an anonymous session that is treated as guest", async () => {
      const response = await postAuth(harness, "/sign-in/anonymous", {});
      expect(response.status).toBe(200);
      const cookie = sessionCookieOf(response)!;
      expect(await harness.readSessionUser(new Headers({ cookie }))).toEqual({ status: "guest" });
    });

    it("deletes the anonymous user when the visitor signs in to a registered account", async () => {
      const anonymous = sessionCookieOf(await postAuth(harness, "/sign-in/anonymous", {}))!;
      const before = (await anonymousUsers(harness)).length;
      const response = await signIn(harness, ANA.email, ANA.password, { cookie: anonymous });
      expect(response.status).toBe(200);
      expect((await anonymousUsers(harness)).length).toBe(before - 1);
    });
  });

  it("rejects a cookie-bearing request from an untrusted origin (library CSRF check)", async () => {
    const cookie = sessionCookieOf(await signIn(harness, ANA.email, ANA.password))!;
    const response = await postAuth(harness, "/sign-out", {}, { cookie, origin: "https://evil.example" });
    expect(response.status).toBe(403);
    expect((await response.json()).code).toBe("INVALID_ORIGIN");
  });
});

describe("CA23: database unavailable", () => {
  let harness: AuthHarness;
  let cookie: string;

  beforeAll(async () => {
    harness = await createAuthHarness();
    await createConfirmedAccount(harness, ANA.name, ANA.email, ANA.password);
    cookie = sessionCookieOf(await signIn(harness, ANA.email, ANA.password))!;
    await harness.close();
  }, TEST_DATABASE_TIMEOUT_MS);

  it("answers the auth route with a clean 503", async () => {
    const response = await signIn(harness, ANA.email, ANA.password);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ code: AUTH_UNAVAILABLE_CODE, message: expect.any(String) });
  });

  it("reports the session as unavailable instead of guest", async () => {
    expect(await harness.readSessionUser(new Headers({ cookie }))).toEqual({ status: "unavailable" });
  });
});
