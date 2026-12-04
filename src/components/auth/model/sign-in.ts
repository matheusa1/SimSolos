import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ERROR_CODES } from "@/lib/auth-rules";
import type { AuthClientPort, AuthRequestError } from "./auth-client-port";
import { invalid, refusalOrFailure, sendAuthRequest, type Failed, type FieldRefusals, type Invalid } from "./auth-request";
import * as validation from "./validation";

const texts = ptBR.auth;

export type SignInValues = { email: string; password: string };

export type SignInField = keyof SignInValues;

export type SignInOutcome =
  | Invalid<SignInField>
  | Failed
  | { status: "signedIn" }
  | { status: "invalidCredentials"; message: string }
  | { status: "unverified"; email: string; message: string };

const REFUSALS: FieldRefusals<SignInField> = {
  [AUTH_ERROR_CODES.invalidEmail]: { email: texts.errors.invalidEmail },
};

export function validateSignIn({ email, password }: SignInValues) {
  return validation.collectErrors<SignInField>({
    email: validation.emailError(email),
    password: validation.requiredError(password),
  });
}

/** An over-long password cannot be right: it gets the same single message as a wrong one (CA07). */
const WRONG_CREDENTIALS: readonly string[] = [AUTH_ERROR_CODES.invalidCredentials, AUTH_ERROR_CODES.passwordTooLong];

function refusedSignIn(error: AuthRequestError, email: string): SignInOutcome {
  if (WRONG_CREDENTIALS.includes(error.code ?? "")) {
    return { status: "invalidCredentials", message: texts.signIn.invalidCredentials };
  }
  if (error.code === AUTH_ERROR_CODES.emailNotVerified) {
    return { status: "unverified", email, message: texts.signIn.unverified };
  }
  return refusalOrFailure(error, REFUSALS);
}

/**
 * Sends no `callbackURL`: with one, the client navigates to it after a successful sign-in. The
 * server pins the callback of the confirmation link it resends to unverified accounts.
 */
export async function submitSignIn(client: AuthClientPort, values: SignInValues): Promise<SignInOutcome> {
  const fieldErrors = validateSignIn(values);
  if (fieldErrors) return invalid(fieldErrors);
  const email = values.email.trim();
  const error = await sendAuthRequest(() => client.signIn.email({ email, password: values.password }));
  return error ? refusedSignIn(error, email) : { status: "signedIn" };
}
