import type { EmailSender } from "@/server/email/sender";

/** Schedules work to run after the response is sent. */
export type BackgroundRunner = (task: Promise<unknown>) => void;

type AuthEmailData = { user: { email: string; name: string }; url: string };

/**
 * The auth library awaits these callbacks on some endpoints. Delivery may take seconds, so it is
 * handed to the background runner and the callback resolves at once: the response time must not
 * reveal whether an account exists. The sender never rejects.
 */
export function createEmailCallbacks(email: EmailSender, runInBackground: BackgroundRunner) {
  return {
    sendVerificationEmail: async ({ user, url }: AuthEmailData) => {
      runInBackground(email.sendAccountConfirmationEmail({ to: user.email, name: user.name, url }));
    },
    sendResetPassword: async ({ user, url }: AuthEmailData) => {
      runInBackground(email.sendPasswordResetEmail({ to: user.email, name: user.name, url }));
    },
  };
}
