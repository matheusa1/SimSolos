import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ERROR_CODES } from "@/lib/auth-rules";
import { submitSignIn, validateSignIn } from "./sign-in";
import { disconnects, fakeAuthClient, refuses } from "./testing/fake-auth-client";

const { errors, failures, signIn } = ptBR.auth;
const VALUES = { email: " ana@teste.local ", password: "SenhaForte123" };

describe("sign in", () => {
  it("points the error of every empty field", () => {
    expect(validateSignIn({ email: "", password: "" })).toEqual({ email: errors.required, password: errors.required });
  });

  it("does not apply the new password rules to an existing password", () => {
    expect(validateSignIn({ email: "ana@teste.local", password: "123" })).toBeNull();
  });

  it("does not call the server with invalid values", async () => {
    const client = fakeAuthClient();
    const outcome = await submitSignIn(client, { ...VALUES, email: "ana@" });
    expect(outcome).toEqual({ status: "invalid", fieldErrors: { email: errors.invalidEmail } });
    expect(client.signIn.email).not.toHaveBeenCalled();
  });

  it("CA07: signs in without a callback URL, which would make the client navigate away", async () => {
    const client = fakeAuthClient();
    expect(await submitSignIn(client, VALUES)).toEqual({ status: "signedIn" });
    expect(client.signIn.email).toHaveBeenCalledWith({ email: "ana@teste.local", password: "SenhaForte123" });
  });

  it("CA07: gives a single message for wrong credentials", async () => {
    const client = fakeAuthClient(refuses(401, AUTH_ERROR_CODES.invalidCredentials));
    expect(await submitSignIn(client, VALUES)).toEqual({ status: "invalidCredentials", message: signIn.invalidCredentials });
  });

  it("CA07: treats a password above the server limit as wrong credentials", async () => {
    const client = fakeAuthClient(refuses(400, AUTH_ERROR_CODES.passwordTooLong));
    expect(await submitSignIn(client, VALUES)).toEqual({ status: "invalidCredentials", message: signIn.invalidCredentials });
  });

  it("CA07: explains the unconfirmed account and keeps the e-mail for a resend", async () => {
    const client = fakeAuthClient(refuses(403, AUTH_ERROR_CODES.emailNotVerified));
    expect(await submitSignIn(client, VALUES)).toEqual({
      status: "unverified",
      email: "ana@teste.local",
      message: signIn.unverified,
    });
  });

  it("shows the server refusal of the e-mail on its field", async () => {
    const client = fakeAuthClient(refuses(400, AUTH_ERROR_CODES.invalidEmail));
    expect(await submitSignIn(client, VALUES)).toEqual({ status: "invalid", fieldErrors: { email: errors.invalidEmail } });
  });

  it.each([
    ["an untrusted origin", refuses(403, AUTH_ERROR_CODES.invalidOrigin), failures.unknown],
    ["CA23: unavailability", refuses(503), failures.unavailable],
    ["rate limiting", refuses(429), failures.rateLimited],
    ["a network failure", disconnects, failures.network],
  ])("reports %s", async (_, answer, message) => {
    expect(await submitSignIn(fakeAuthClient(answer), VALUES)).toEqual({ status: "failed", message });
  });
});
