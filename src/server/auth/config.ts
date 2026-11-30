export type AuthEnv = Readonly<Record<string, string | undefined>>;

export type AuthConfig = {
  /** Undefined outside production: the library falls back to its development secret. */
  secret: string | undefined;
  baseURL: string | undefined;
};

export class AuthSecretMissingError extends Error {
  constructor() {
    super("BETTER_AUTH_SECRET is not set");
    this.name = "AuthSecretMissingError";
  }
}

export class AuthBaseUrlMissingError extends Error {
  constructor() {
    super("BETTER_AUTH_URL is not set");
    this.name = "AuthBaseUrlMissingError";
  }
}

function readTrimmed(env: AuthEnv, key: string): string | undefined {
  return env[key]?.trim() || undefined;
}

/**
 * Fails closed in production: never a missing (thus well-known default) secret, and never a missing
 * base URL, which the library would take from the request's Host header into e-mailed token links.
 */
export function readAuthConfig(env: AuthEnv): AuthConfig {
  const secret = readTrimmed(env, "BETTER_AUTH_SECRET");
  if (!secret && env.NODE_ENV === "production") throw new AuthSecretMissingError();
  const baseURL = readTrimmed(env, "BETTER_AUTH_URL");
  if (!baseURL && env.NODE_ENV === "production") throw new AuthBaseUrlMissingError();
  return { secret, baseURL };
}
