import { sql } from "drizzle-orm";
import { withTimeout } from "@/lib/with-timeout";
import type { AccountResult } from "@/server/account/with-account";
import { describeErrorSafely } from "@/server/auth/safe-log";
import type { Database } from "@/server/db/database";
import type { HistoryPage } from "./history-types";

/** Upper bound for the whole check, so the page never hangs on an unreachable database (CA23). */
export const DATABASE_CHECK_TIMEOUT_MS = 3000;

export type HistoryPageLoaderDependencies = {
  loadHistory: (rawPage: unknown) => Promise<AccountResult<HistoryPage>>;
  getDb: () => Database;
  logger: { error: (message: string) => void };
  /** Defaults to `DATABASE_CHECK_TIMEOUT_MS`. */
  timeoutMs?: number;
};

async function pingDatabase({ getDb, logger }: HistoryPageLoaderDependencies): Promise<boolean> {
  try {
    await getDb().execute(sql`select 1`);
    return true;
  } catch (error) {
    logger.error(`[history] database check failed: ${describeErrorSafely(error)}`);
    return false;
  }
}

function isDatabaseAvailable(deps: HistoryPageLoaderDependencies): Promise<boolean> {
  const onTimeout = () => deps.logger.error("[history] database check timed out");
  return withTimeout(pingDatabase(deps), deps.timeoutMs ?? DATABASE_CHECK_TIMEOUT_MS, false, onTimeout);
}

/**
 * A guest without a session cookie is answered without touching the database, so only then is it
 * checked: the history must report unavailability (CA23) instead of inviting to sign in (CA02).
 */
export function createHistoryPageLoader(deps: HistoryPageLoaderDependencies) {
  return async (rawPage: unknown): Promise<AccountResult<HistoryPage>> => {
    const result = await deps.loadHistory(rawPage);
    if (result.ok || result.reason !== "unauthenticated") return result;
    return (await isDatabaseAvailable(deps)) ? result : { ok: false, reason: "unavailable" };
  };
}
