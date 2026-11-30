import { AUTH_ROUTES } from "@/lib/auth-routes";
import type { EmailSender } from "@/server/email/sender";

/** Schedules work to run after the response is sent. */
export type BackgroundRunner = (task: Promise<unknown>) => void;

type AuthEmailData = { user: { email: string; name: string }; url: string };

/**
 * The library takes the callback URL from each request (`/` when absent). It is pinned here because
 * the sign-in form cannot send one: the client would navigate to it after a successful sign-in.
 */
function toConfirmationPage(url: string): string {
  const link = new URL(url);
  link.searchParams.set("callbackURL", AUTH_ROUTES.confirmEmail);
  return link.toString();
}

/**
 * The auth library awaits these callbacks on some endpoints. Delivery may take seconds, so it is
 * handed to the background runner and the callback resolves at once: the response time must not
 * reveal whether an account exists. The sender never rejects.
 */
export function createEmailCallbacks(email: EmailSender, runInBackground: BackgroundRunner) {
  return {
    sendVerificationEmail: async ({ user, url }: AuthEmailData) => {
      const link = toConfirmationPage(url);
      runInBackground(email.sendAccountConfirmationEmail({ to: user.email, name: user.name, url: link }));
    },
    sendResetPassword: async ({ user, url }: AuthEmailData) => {
      runInBackground(email.sendPasswordResetEmail({ to: user.email, name: user.name, url }));
    },
  };
}
