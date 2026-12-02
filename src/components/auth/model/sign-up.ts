import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ERROR_CODES } from "@/lib/auth-rules";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { fillTemplate } from "@/lib/format";
import type { AuthClientPort } from "./auth-client-port";
import { invalid, refusalOrFailure, sendAuthRequest, type Failed, type FieldRefusals, type Invalid } from "./auth-request";
import * as validation from "./validation";

const texts = ptBR.auth;

export type SignUpValues = { name: string; email: string; password: string };

export type SignUpField = keyof SignUpValues;

export type SignUpOutcome =
  | Invalid<SignUpField>
  | Failed
  | { status: "checkEmail"; email: string; message: string };

const REFUSALS: FieldRefusals<SignUpField> = {
  [AUTH_ERROR_CODES.invalidName]: { name: texts.errors.invalidName },
  [AUTH_ERROR_CODES.invalidEmail]: { email: texts.errors.invalidEmail },
  [AUTH_ERROR_CODES.passwordTooShort]: { password: validation.PASSWORD_TOO_SHORT_MESSAGE },
  [AUTH_ERROR_CODES.passwordTooLong]: { password: validation.PASSWORD_TOO_LONG_MESSAGE },
};

export function validateSignUp({ name, email, password }: SignUpValues) {
  return validation.collectErrors<SignUpField>({
    name: validation.nameError(name),
    email: validation.emailError(email),
    password: validation.newPasswordError(password),
  });
}

/** The server answers a registered e-mail like a new one, so both end in `checkEmail` (CA05). */
export async function submitSignUp(client: AuthClientPort, values: SignUpValues): Promise<SignUpOutcome> {
  const fieldErrors = validateSignUp(values);
  if (fieldErrors) return invalid(fieldErrors);
  const email = values.email.trim();
  const body = { name: values.name.trim(), email, password: values.password, callbackURL: AUTH_ROUTES.confirmEmail };
  const error = await sendAuthRequest(() => client.signUp.email(body));
  if (error) return refusalOrFailure(error, REFUSALS);
  return { status: "checkEmail", email, message: fillTemplate(texts.signUp.checkEmail, { email }) };
}
