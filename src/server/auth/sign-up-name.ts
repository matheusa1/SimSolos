import { APIError, createAuthMiddleware } from "better-auth/api";
import { AUTH_ERROR_CODES, MAX_NAME_LENGTH } from "@/lib/auth-rules";

export const INVALID_NAME_ERROR = {
  code: AUTH_ERROR_CODES.invalidName,
  message: `Name is required and must have at most ${MAX_NAME_LENGTH} characters`,
};

export function isValidSignUpName(name: unknown): boolean {
  if (typeof name !== "string") return false;
  return name.trim().length > 0 && name.length <= MAX_NAME_LENGTH;
}

/**
 * Runs before sign-up for new and existing e-mails alike, so an invalid name gets the same
 * answer either way (no account enumeration).
 */
export const signUpNameGuard = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/sign-up/email") return;
  if (!isValidSignUpName(ctx.body?.name)) throw APIError.from("BAD_REQUEST", INVALID_NAME_ERROR);
});
