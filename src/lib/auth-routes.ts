/** App pages of the account flows, shared by the account forms and the auth server (client-safe). */
export const AUTH_ROUTES = {
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  /** `redirectTo` of the password reset link. */
  resetPassword: "/reset-password",
  /** `callbackURL` of the account confirmation link. */
  confirmEmail: "/confirm-email",
} as const;
