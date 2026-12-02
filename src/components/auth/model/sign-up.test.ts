import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ERROR_CODES } from "@/lib/auth-rules";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { submitSignUp, validateSignUp } from "./sign-up";
import { disconnects, fakeAuthClient, refuses } from "./testing/fake-auth-client";

const { errors, failures } = ptBR.auth;
const VALUES = { name: " Ana ", email: " ana@teste.local ", password: "SenhaForte123" };

describe("sign up", () => {
  it("CA05: points the error of every empty field", () => {
    expect(validateSignUp({ name: "", email: "", password: "" })).toEqual({
      name: errors.required,
      email: errors.required,
      password: errors.required,
    });
  });

  it("CA05: does not call the server with invalid values", async () => {
    const client = fakeAuthClient();
    const outcome = await submitSignUp(client, { ...VALUES, email: "ana@" });
    expect(outcome).toEqual({ status: "invalid", fieldErrors: { email: errors.invalidEmail } });
    expect(client.signUp.email).not.toHaveBeenCalled();
  });

  it("CA04: creates the account and asks to check the e-mail", async () => {
    const client = fakeAuthClient();
    expect(await submitSignUp(client, VALUES)).toEqual({
      status: "checkEmail",
      email: "ana@teste.local",
      message:
        "Enviamos um link de confirmação para ana@teste.local. Confirme seu e-mail antes de entrar.",
    });
    expect(client.signUp.email).toHaveBeenCalledWith({
      name: "Ana",
      email: "ana@teste.local",
      password: "SenhaForte123",
      callbackURL: AUTH_ROUTES.confirmEmail,
    });
  });

  it.each([
    [AUTH_ERROR_CODES.invalidName, { name: errors.invalidName }],
    [AUTH_ERROR_CODES.invalidEmail, { email: errors.invalidEmail }],
    [AUTH_ERROR_CODES.passwordTooShort, { password: "A senha deve ter ao menos 8 caracteres" }],
    [AUTH_ERROR_CODES.passwordTooLong, { password: "A senha deve ter no máximo 128 caracteres" }],
  ])("CA05: shows the server refusal %s on its field", async (code, fieldErrors) => {
    expect(await submitSignUp(fakeAuthClient(refuses(400, code)), VALUES)).toEqual({ status: "invalid", fieldErrors });
  });

  it("CA23: reports unavailability", async () => {
    const outcome = await submitSignUp(fakeAuthClient(refuses(503)), VALUES);
    expect(outcome).toEqual({ status: "failed", message: failures.unavailable });
  });

  it("reports a network failure", async () => {
    const outcome = await submitSignUp(fakeAuthClient(disconnects), VALUES);
    expect(outcome).toEqual({ status: "failed", message: failures.network });
  });
});
