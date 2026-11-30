import type { ForgotPasswordOutcome, ResendConfirmationOutcome } from "./email-requests";
import type { ResetPasswordOutcome } from "./reset-password";
import type { SignInOutcome } from "./sign-in";
import type { SignUpOutcome } from "./sign-up";

type EmailOutcome = ForgotPasswordOutcome | ResendConfirmationOutcome;

export type AccountOutcome = SignUpOutcome | SignInOutcome | ResetPasswordOutcome | EmailOutcome;

/**
 * Whether the form shows the message as its own refusal. `unverified` and `invalidLink` have
 * dedicated panels. A new status does not compile until it is classified.
 */
const REFUSES_FORM: Record<AccountOutcome["status"], boolean> = {
  failed: true,
  invalidCredentials: true,
  invalid: false,
  unverified: false,
  invalidLink: false,
  checkEmail: false,
  signedIn: false,
  done: false,
  requested: false,
  sent: false,
};

/** Whether the message of an e-mail only form replaces it as its success. */
const COMPLETES_EMAIL_REQUEST: Record<EmailOutcome["status"], boolean> = {
  requested: true,
  sent: true,
  invalid: false,
  failed: false,
};

export function formRefusalMessage(outcome: AccountOutcome | undefined): string | undefined {
  if (!outcome || !("message" in outcome)) return undefined;
  return REFUSES_FORM[outcome.status] ? outcome.message : undefined;
}

export function emailSuccessMessage(outcome: EmailOutcome | undefined): string | undefined {
  if (!outcome || !("message" in outcome)) return undefined;
  return COMPLETES_EMAIL_REQUEST[outcome.status] ? outcome.message : undefined;
}
