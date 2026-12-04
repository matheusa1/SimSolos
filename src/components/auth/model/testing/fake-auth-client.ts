import { vi } from "vitest";
import type { AuthClientPort, AuthRequestError, AuthResponse } from "../auth-client-port";

type Answer = () => AuthResponse;

export const succeeds: Answer = async () => ({ data: {}, error: null });

export function refuses(status: number, code?: string): Answer {
  const error: AuthRequestError = { status, code, message: "internal detail" };
  return async () => ({ data: null, error });
}

export const disconnects: Answer = () => Promise.reject(new TypeError("fetch failed"));

/** Every method answers the same way and records its arguments. */
export function fakeAuthClient(answer: Answer = succeeds) {
  const method = () => vi.fn<(body?: unknown) => AuthResponse>(answer);
  return {
    signUp: { email: method() },
    signIn: { email: method() },
    sendVerificationEmail: method(),
    requestPasswordReset: method(),
    resetPassword: method(),
    signOut: method(),
  } satisfies AuthClientPort;
}
