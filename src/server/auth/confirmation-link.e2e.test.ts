import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MAX_PASSWORD_LENGTH } from "@/lib/auth-rules";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { TEST_DATABASE_TIMEOUT_MS } from "@/server/db/testing/test-database";
import {
  authPathOf,
  createAuthHarness,
  getAuth,
  lastEmailTo,
  postAuth,
  sessionCookieOf,
  signIn,
  signUp,
  type AuthHarness,
} from "./testing/auth-harness";

const BIA = { name: "Bia", email: "bia@teste.local", password: "SenhaForte123" };

function latestLink(harness: AuthHarness): string {
  return authPathOf(lastEmailTo(harness, BIA.email, "accountConfirmation").url);
}

describe("account confirmation link", () => {
  let harness: AuthHarness;

  beforeAll(async () => {
    harness = await createAuthHarness();
    await signUp(harness, BIA.name, BIA.email, BIA.password);
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => harness.close());

  it("CA07: points the link resent on sign-in to the confirmation page", async () => {
    expect((await signIn(harness, BIA.email, BIA.password)).status).toBe(403);
    const response = await getAuth(harness, latestLink(harness).replace("token=", "token=x"));
    expect(response.headers.get("location")).toBe(`${AUTH_ROUTES.confirmEmail}?error=INVALID_TOKEN`);
  });

  it("ignores a callback URL chosen by the client", async () => {
    await postAuth(harness, "/send-verification-email", { email: BIA.email, callbackURL: "/analysis" });
    const link = new URLSearchParams(latestLink(harness).split("?")[1]);
    expect(link.get("callbackURL")).toBe(AUTH_ROUTES.confirmEmail);
  });

  it("refuses a resend carrying an anonymous session cookie, so the form must omit credentials", async () => {
    const cookie = sessionCookieOf(await postAuth(harness, "/sign-in/anonymous", {}));
    const response = await postAuth(harness, "/send-verification-email", { email: BIA.email }, { cookie });
    expect((await response.json()).code).toBe("EMAIL_MISMATCH");
  });

  it("CA05: rejects a password above the shared maximum length", async () => {
    const response = await signUp(harness, "Caio", "caio@teste.local", "a".repeat(MAX_PASSWORD_LENGTH + 1));
    expect((await response.json()).code).toBe("PASSWORD_TOO_LONG");
  });
});
