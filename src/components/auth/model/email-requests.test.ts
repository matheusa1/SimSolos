import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ERROR_CODES } from "@/lib/auth-rules";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { submitForgotPassword, submitResendConfirmation, validateEmailRequest } from "./email-requests";
import { disconnects, fakeAuthClient, refuses } from "./testing/fake-auth-client";

const { errors, failures, forgotPassword, resendConfirmation } = ptBR.auth;
const VALUES = { email: " ana@teste.local " };

describe.each([
  ["forgot password", submitForgotPassword],
  ["resend confirmation", submitResendConfirmation],
])("%s", (_, submit) => {
  it("does not call the server with a malformed e-mail", async () => {
    const client = fakeAuthClient();
    const outcome = await submit(client, { email: "ana@" });
    expect(outcome).toEqual({ status: "invalid", fieldErrors: { email: errors.invalidEmail } });
    expect(client.requestPasswordReset).not.toHaveBeenCalled();
    expect(client.sendVerificationEmail).not.toHaveBeenCalled();
  });

  it.each([AUTH_ERROR_CODES.invalidEmail, AUTH_ERROR_CODES.validationError])(
    "shows the server refusal %s on the e-mail",
    async (code) => {
      const outcome = await submit(fakeAuthClient(refuses(400, code)), VALUES);
      expect(outcome).toEqual({ status: "invalid", fieldErrors: { email: errors.invalidEmail } });
    },
  );

  it.each([
    ["CA23: unavailability", refuses(503), failures.unavailable],
    ["rate limiting", refuses(429), failures.rateLimited],
    ["a network failure", disconnects, failures.network],
    ["an unknown error", refuses(400, "BOOM"), failures.unknown],
  ])("reports %s", async (_, answer, message) => {
    expect(await submit(fakeAuthClient(answer), VALUES)).toEqual({ status: "failed", message });
  });
});

describe("e-mail requests", () => {
  it("requires the e-mail", () => {
    expect(validateEmailRequest({ email: "" })).toEqual({ email: errors.required });
  });

  it("CA09: answers a reset request with a neutral message and the reset page as destination", async () => {
    const client = fakeAuthClient();
    const outcome = await submitForgotPassword(client, VALUES);
    expect(outcome).toEqual({ status: "requested", message: forgotPassword.requested });
    expect(client.requestPasswordReset).toHaveBeenCalledWith({
      email: "ana@teste.local",
      redirectTo: AUTH_ROUTES.resetPassword,
    });
  });

  it("CA06: resends the confirmation without the cookies of an anonymous session", async () => {
    const client = fakeAuthClient();
    const outcome = await submitResendConfirmation(client, VALUES);
    expect(outcome).toEqual({ status: "sent", message: resendConfirmation.sent });
    expect(client.sendVerificationEmail).toHaveBeenCalledWith({
      email: "ana@teste.local",
      callbackURL: AUTH_ROUTES.confirmEmail,
      fetchOptions: { credentials: "omit" },
    });
  });
});
