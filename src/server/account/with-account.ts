import type { Database } from "@/server/db/database";
import type { SessionUserResult } from "@/server/auth/session-user";

export type AccountFailure = "unauthenticated" | "unavailable" | "notFound" | "invalid";

export type AccountResult<T> = { ok: true; data: T } | { ok: false; reason: AccountFailure };

/** Expected failure thrown by an account operation. Someone else's item is "notFound" too (CA18). */
export class AccountError extends Error {
  constructor(readonly reason: "notFound" | "invalid") {
    super(reason);
    this.name = "AccountError";
  }
}

export type AccountContext = { userId: string; db: Database };

/**
 * Rejects a change asked for another account than the session one (e.g. switched in another tab).
 * `expectedUserId` comes from the client, so it can only cause a rejection (CA18, CA21).
 */
export function assertExpectedUser(expectedUserId: unknown, userId: string): void {
  if (expectedUserId !== userId) throw new AccountError("invalid");
}

export type AccountRunnerDependencies = {
  getSessionUser: () => Promise<SessionUserResult>;
  getDb: () => Database;
  logger: { error: (message: string) => void };
};

export type AccountRunner = <T>(operation: (context: AccountContext) => Promise<T>) => Promise<AccountResult<T>>;

/** Only the error code or class name: messages may carry SQL parameters. */
function safeReason(error: unknown): string {
  const { code, name } = (error ?? {}) as { code?: unknown; name?: unknown };
  return typeof code === "string" ? code : typeof name === "string" ? name : "UnknownError";
}

/** Runs an operation for the registered user of the session; identity never comes from the client. */
export function createAccountRunner({ getSessionUser, getDb, logger }: AccountRunnerDependencies): AccountRunner {
  return async (operation) => {
    try {
      const session = await getSessionUser();
      if (session.status === "unavailable") return { ok: false, reason: "unavailable" };
      if (session.status !== "registered") return { ok: false, reason: "unauthenticated" };
      return { ok: true, data: await operation({ userId: session.user.id, db: getDb() }) };
    } catch (error) {
      if (error instanceof AccountError) return { ok: false, reason: error.reason };
      logger.error(`[account] operation failed: ${safeReason(error)}`);
      return { ok: false, reason: "unavailable" };
    }
  };
}
