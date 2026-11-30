import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { MAX_NAME_LENGTH, MAX_PASSWORD_LENGTH } from "@/lib/auth-rules";
import { collectErrors, emailError, nameError, newPasswordError, requiredError } from "./validation";

const errors = ptBR.auth.errors;

describe("account field validation", () => {
  it.each(["", "   "])("CA05: requires the name (%j)", (name) => {
    expect(nameError(name)).toBe(errors.required);
  });

  it("CA05: bounds the name at the shared maximum, ignoring surrounding spaces", () => {
    expect(nameError(` ${"a".repeat(MAX_NAME_LENGTH)} `)).toBeUndefined();
    expect(nameError("a".repeat(MAX_NAME_LENGTH + 1))).toBe("O nome deve ter no máximo 100 caracteres");
  });

  it("CA05: requires the e-mail", () => {
    expect(emailError("  ")).toBe(errors.required);
  });

  it.each(["ana@", "ana", "ana@teste", "a na@teste.local"])("CA05: rejects the malformed e-mail %j", (email) => {
    expect(emailError(email)).toBe(errors.invalidEmail);
  });

  it("accepts a valid e-mail with surrounding spaces", () => {
    expect(emailError(" ana@teste.local ")).toBeUndefined();
  });

  it("CA05: requires the new password", () => {
    expect(newPasswordError("")).toBe(errors.required);
  });

  it("CA05: accepts a new password only within the shared limits", () => {
    expect(newPasswordError("1234567")).toBe("A senha deve ter ao menos 8 caracteres");
    expect(newPasswordError("12345678")).toBeUndefined();
    expect(newPasswordError("a".repeat(MAX_PASSWORD_LENGTH))).toBeUndefined();
    expect(newPasswordError("a".repeat(MAX_PASSWORD_LENGTH + 1))).toBe("A senha deve ter no máximo 128 caracteres");
  });

  it("only requires a value where no other rule applies", () => {
    expect(requiredError("")).toBe(errors.required);
    expect(requiredError("1")).toBeUndefined();
  });

  it("keeps only the fields with errors, or null when all are valid", () => {
    expect(collectErrors({ name: undefined, email: "bad" })).toEqual({ email: "bad" });
    expect(collectErrors({ name: undefined, email: undefined })).toBeNull();
  });
});
