/** Account rules shared by the auth server config and the account forms (client-safe). */
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

/** The name is rendered in e-mails, so it is bounded at sign-up. */
export const MAX_NAME_LENGTH = 100;

/** Error codes the auth API answers with (`error.code` in the client, `code` in the JSON body). */
export const AUTH_ERROR_CODES = {
  invalidName: "INVALID_NAME",
  invalidEmail: "INVALID_EMAIL",
  passwordTooShort: "PASSWORD_TOO_SHORT",
  passwordTooLong: "PASSWORD_TOO_LONG",
  invalidCredentials: "INVALID_EMAIL_OR_PASSWORD",
  emailNotVerified: "EMAIL_NOT_VERIFIED",
  invalidToken: "INVALID_TOKEN",
  tokenExpired: "TOKEN_EXPIRED",
  userNotFound: "USER_NOT_FOUND",
  validationError: "VALIDATION_ERROR",
  invalidOrigin: "INVALID_ORIGIN",
  serviceUnavailable: "SERVICE_UNAVAILABLE",
} as const;
