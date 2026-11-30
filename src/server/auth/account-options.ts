import type { BetterAuthOptions } from "better-auth";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/auth-rules";
import type { EmailSender } from "@/server/email/sender";
import { createEmailCallbacks, type BackgroundRunner } from "./email-callbacks";

type AccountOptions = Pick<BetterAuthOptions, "emailAndPassword" | "emailVerification">;

/**
 * E-mail and password accounts: confirmation required before signing in (resent on an unverified
 * sign-in attempt), and a password reset revokes every open session.
 */
export function createAccountOptions(email: EmailSender, runInBackground: BackgroundRunner) {
  const { sendVerificationEmail, sendResetPassword } = createEmailCallbacks(email, runInBackground);
  return {
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      maxPasswordLength: MAX_PASSWORD_LENGTH,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword,
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail,
    },
  } satisfies AccountOptions;
}
