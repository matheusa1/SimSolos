import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ERROR_CODES } from "@/lib/auth-rules";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import type { AuthClientPort, AuthResponse } from "./auth-client-port";
import { invalid, refusalOrFailure, sendAuthRequest, type Failed, type FieldRefusals, type Invalid } from "./auth-request";
import * as validation from "./validation";

/** Forms that only take an e-mail and never reveal whether it has an account. */
const texts = ptBR.auth;

export type EmailRequestValues = { email: string };

export type EmailRequestField = keyof EmailRequestValues;

type Answered<Status extends string> =
  | Invalid<EmailRequestField>
  | Failed
  | { status: Status; message: string };

export type ForgotPasswordOutcome = Answered<"requested">;

export type ResendConfirmationOutcome = Answered<"sent">;

const MALFORMED_EMAIL = { email: texts.errors.invalidEmail };

const REFUSALS: FieldRefusals<EmailRequestField> = {
  [AUTH_ERROR_CODES.invalidEmail]: MALFORMED_EMAIL,
  [AUTH_ERROR_CODES.validationError]: MALFORMED_EMAIL,
};

export function validateEmailRequest({ email }: EmailRequestValues) {
  return validation.collectErrors<EmailRequestField>({ email: validation.emailError(email) });
}

async function submitEmail<Status extends string>(
  values: EmailRequestValues,
  send: (email: string) => AuthResponse,
  success: { status: Status; message: string },
): Promise<Answered<Status>> {
  const fieldErrors = validateEmailRequest(values);
  if (fieldErrors) return invalid(fieldErrors);
  const error = await sendAuthRequest(() => send(values.email.trim()));
  return error ? refusalOrFailure(error, REFUSALS) : success;
}

export function submitForgotPassword(client: AuthClientPort, values: EmailRequestValues): Promise<ForgotPasswordOutcome> {
  const send = (email: string) => client.requestPasswordReset({ email, redirectTo: AUTH_ROUTES.resetPassword });
  return submitEmail(values, send, { status: "requested", message: texts.forgotPassword.requested });
}

/**
 * Cookies are omitted because with a session (the silent anonymous one included) the server only
 * accepts the session's own e-mail.
 */
export function submitResendConfirmation(
  client: AuthClientPort,
  values: EmailRequestValues,
): Promise<ResendConfirmationOutcome> {
  const send = (email: string) =>
    client.sendVerificationEmail({
      email,
      callbackURL: AUTH_ROUTES.confirmEmail,
      fetchOptions: { credentials: "omit" },
    });
  return submitEmail(values, send, { status: "sent", message: texts.resendConfirmation.sent });
}
