import type { BetterAuthOptions } from "better-auth";
import { describeErrorSafely, sanitizeLogMessage } from "./safe-log";

type AuthLogger = NonNullable<BetterAuthOptions["logger"]>;
type AuthLogLevel = NonNullable<AuthLogger["level"]>;

/** Where the sanitized lines go (the console in production). */
export type AuthLogSink = Pick<Console, AuthLogLevel>;

/**
 * Library warnings and errors are useful for diagnosis, but they come with raw error objects and,
 * for database failures, the query and its parameters. Only the sanitized message and the error
 * names/codes reach the sink; at `warn`, the library never produces its debug payloads.
 */
export function createAuthLogger(sink: AuthLogSink): AuthLogger {
  return {
    level: "warn",
    log: (level, message, ...args) => sink[level](formatLine(message, args)),
  };
}

function formatLine(message: unknown, args: unknown[]): string {
  const line = `[auth] ${sanitizeLogMessage(message)}`;
  return args.length > 0 ? `${line} | ${args.map(describeErrorSafely).join(" | ")}` : line;
}

/**
 * Endpoint errors are rethrown to the route handler instead of the library logging the raw error
 * (with the failing query and its parameters) to the console; the handler logs it safely.
 */
export function createLogOptions(sink: AuthLogSink) {
  return {
    logger: createAuthLogger(sink),
    onAPIError: { throw: true },
  } satisfies Pick<BetterAuthOptions, "logger" | "onAPIError">;
}
