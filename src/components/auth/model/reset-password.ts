import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ERROR_CODES } from "@/lib/auth-rules";
import type { AuthClientPort, AuthRequestError } from "./auth-client-port";
import { invalid, refusalOrFailure, sendAuthRequest, type Failed, type FieldRefusals, type Invalid } from "./auth-request";
import * as validation from "./validation";

const texts = ptBR.auth;

export type ResetPasswordValues = { password: string };

export type ResetPasswordField = keyof ResetPasswordValues;

export type ResetPasswordOutcome =
  | Invalid<ResetPasswordField>
  | Failed
  | { status: "done"; message: string }
  | { status: "invalidLink"; message: string };

const REFUSALS: FieldRefusals<ResetPasswordField> = {
  [AUTH_ERROR_CODES.passwordTooShort]: { password: validation.PASSWORD_TOO_SHORT_MESSAGE },
  [AUTH_ERROR_CODES.passwordTooLong]: { password: validation.PASSWORD_TOO_LONG_MESSAGE },
};

const LINK_REFUSAL_CODES: ReadonlySet<string> = new Set([
  AUTH_ERROR_CODES.invalidToken,
  AUTH_ERROR_CODES.tokenExpired,
  AUTH_ERROR_CODES.userNotFound,
]);

export function validateResetPassword({ password }: ResetPasswordValues) {
  return validation.collectErrors<ResetPasswordField>({ password: validation.newPasswordError(password) });
}

function refusedReset(error: AuthRequestError): ResetPasswordOutcome {
  if (error.code !== undefined && LINK_REFUSAL_CODES.has(error.code)) {
    return { status: "invalidLink", message: texts.invalidLink.passwordReset };
  }
  return refusalOrFailure(error, REFUSALS);
}

export async function submitResetPassword(
  client: AuthClientPort,
  token: string,
  values: ResetPasswordValues,
): Promise<ResetPasswordOutcome> {
  const fieldErrors = validateResetPassword(values);
  if (fieldErrors) return invalid(fieldErrors);
  const error = await sendAuthRequest(() => client.resetPassword({ newPassword: values.password, token }));
  return error ? refusedReset(error) : { status: "done", message: texts.resetPassword.done };
}
