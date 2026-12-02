/** Error of the auth API as the browser client reports it. */
export type AuthRequestError = { status: number; code?: string; message?: string };

/** The client resolves refused requests with `error` set, and rejects when the request itself fails. */
export type AuthResponse = Promise<{ data: unknown; error: AuthRequestError | null }>;

/** The part of `@/lib/auth-client` the account forms use. */
export type AuthClientPort = {
  signUp: {
    email(body: { name: string; email: string; password: string; callbackURL: string }): AuthResponse;
  };
  signIn: { email(body: { email: string; password: string }): AuthResponse };
  sendVerificationEmail(body: {
    email: string;
    callbackURL: string;
    fetchOptions: { credentials: "omit" };
  }): AuthResponse;
  requestPasswordReset(body: { email: string; redirectTo: string }): AuthResponse;
  resetPassword(body: { newPassword: string; token: string }): AuthResponse;
  signOut(): AuthResponse;
};
