import { z } from "zod";
import { ptBR } from "@/i18n/pt-BR";
import { MAX_NAME_LENGTH, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/auth-rules";
import { fillTemplate } from "@/lib/format";

const texts = ptBR.auth.errors;

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

export const PASSWORD_TOO_SHORT_MESSAGE = fillTemplate(texts.passwordTooShort, { min: MIN_PASSWORD_LENGTH });
export const PASSWORD_TOO_LONG_MESSAGE = fillTemplate(texts.passwordTooLong, { max: MAX_PASSWORD_LENGTH });

/** Same rule the auth server applies (zod's e-mail format). */
const emailSchema = z.email();

export function requiredError(value: string): string | undefined {
  return value === "" ? texts.required : undefined;
}

export function nameError(name: string): string | undefined {
  const trimmed = name.trim();
  if (trimmed === "") return texts.required;
  if (trimmed.length > MAX_NAME_LENGTH) return fillTemplate(texts.nameTooLong, { max: MAX_NAME_LENGTH });
  return undefined;
}

export function emailError(email: string): string | undefined {
  const trimmed = email.trim();
  if (trimmed === "") return texts.required;
  return emailSchema.safeParse(trimmed).success ? undefined : texts.invalidEmail;
}

export function newPasswordError(password: string): string | undefined {
  if (password === "") return texts.required;
  if (password.length < MIN_PASSWORD_LENGTH) return PASSWORD_TOO_SHORT_MESSAGE;
  if (password.length > MAX_PASSWORD_LENGTH) return PASSWORD_TOO_LONG_MESSAGE;
  return undefined;
}

export function collectErrors<Field extends string>(
  checks: Record<Field, string | undefined>,
): FieldErrors<Field> | null {
  const failed = Object.entries(checks).filter(([, message]) => message !== undefined);
  return failed.length > 0 ? (Object.fromEntries(failed) as FieldErrors<Field>) : null;
}
