import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ERROR_CODES } from "@/lib/auth-rules";
import { submitResetPassword, validateResetPassword } from "./reset-password";
import { disconnects, fakeAuthClient, refuses } from "./testing/fake-auth-client";

const { errors, failures, resetPassword, invalidLink } = ptBR.auth;
const TOKEN = "token-123";
const VALUES = { password: "NovaSenha456" };

describe("reset password", () => {
  it("CA09: applies the new password rules", () => {
    expect(validateResetPassword({ password: "" })).toEqual({ password: errors.required });
    expect(validateResetPassword({ password: "1234567" })).toEqual({
      password: "A senha deve ter ao menos 8 caracteres",
    });
  });

  it("CA09: does not call the server with a short password", async () => {
    const client = fakeAuthClient();
    expect((await submitResetPassword(client, TOKEN, { password: "1234567" })).status).toBe("invalid");
    expect(client.resetPassword).not.toHaveBeenCalled();
  });

  it("CA09: changes the password with the link token", async () => {
    const client = fakeAuthClient();
    const outcome = await submitResetPassword(client, TOKEN, VALUES);
    expect(outcome).toEqual({ status: "done", message: resetPassword.done });
    expect(client.resetPassword).toHaveBeenCalledWith({ newPassword: "NovaSenha456", token: TOKEN });
  });

  it.each([AUTH_ERROR_CODES.invalidToken, AUTH_ERROR_CODES.tokenExpired, AUTH_ERROR_CODES.userNotFound])(
    "CA09: reports a refused link (%s) so a new one can be requested",
    async (code) => {
      const outcome = await submitResetPassword(fakeAuthClient(refuses(400, code)), TOKEN, VALUES);
      expect(outcome).toEqual({ status: "invalidLink", message: invalidLink.passwordReset });
    },
  );

  it.each([
    [AUTH_ERROR_CODES.passwordTooShort, "A senha deve ter ao menos 8 caracteres"],
    [AUTH_ERROR_CODES.passwordTooLong, "A senha deve ter no máximo 128 caracteres"],
  ])("shows the server refusal %s on the password", async (code, password) => {
    const outcome = await submitResetPassword(fakeAuthClient(refuses(400, code)), TOKEN, VALUES);
    expect(outcome).toEqual({ status: "invalid", fieldErrors: { password } });
  });

  it.each([
    ["CA23: unavailability", refuses(503), failures.unavailable],
    ["rate limiting", refuses(429), failures.rateLimited],
    ["a network failure", disconnects, failures.network],
  ])("reports %s", async (_, answer, message) => {
    const outcome = await submitResetPassword(fakeAuthClient(answer), TOKEN, VALUES);
    expect(outcome).toEqual({ status: "failed", message });
  });
});
