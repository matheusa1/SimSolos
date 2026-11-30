import { withTimeout } from "@/lib/with-timeout";
import type { AccountRunner } from "@/server/account/with-account";
import type { Database } from "@/server/db/database";
import { parseHistoryEntry, SAMPLE_LABEL_MAX_LENGTH, type HistoryEntry, type RawHistoryEntry } from "@/server/history";
import { interpretAnalysis, type AnalysisFieldErrors, type AnalysisResult } from "./interpret-analysis";

/**
 * Upper bound for the whole history step (session lookup + save), above the connection timeout so
 * an unreachable database still reports itself; past it the result is returned as `failed`.
 */
export const HISTORY_SAVE_TIMEOUT_MS = 4000;

/** `skipped`: guest or anonymous (CA02); `failed`: account unavailable or the save failed (CA12, CA23). */
export type HistoryStatus = "saved" | "failed" | "skipped";

export type InterpretationResponse =
  | { ok: true; result: AnalysisResult; history: HistoryStatus }
  | { ok: false; fieldErrors: AnalysisFieldErrors };

export type InterpretationDependencies = {
  runForAccount: AccountRunner;
  save: (db: Database, userId: string, entry: HistoryEntry) => Promise<unknown>;
  logger: { error: (message: string) => void };
  /** Defaults to `HISTORY_SAVE_TIMEOUT_MS`. */
  timeoutMs?: number;
};

/** The label comes from the client: anything else than text is ignored and long text is cut, never rejected. */
function labelForHistory(raw: unknown): string | null {
  return typeof raw === "string" ? raw.trim().slice(0, SAMPLE_LABEL_MAX_LENGTH) : null;
}

async function recordHistory(deps: InterpretationDependencies, raw: RawHistoryEntry): Promise<HistoryStatus> {
  const entry = parseHistoryEntry({ ...raw, sampleLabel: labelForHistory(raw.sampleLabel) });
  if (!entry) {
    deps.logger.error("[history] interpreted analysis is not a valid history entry");
    return "failed";
  }
  const saved = await deps.runForAccount(({ userId, db }) => deps.save(db, userId, entry));
  if (saved.ok) return "saved";
  return saved.reason === "unauthenticated" ? "skipped" : "failed";
}

/** History problems never reach the interpretation: they only turn into the `failed` status. */
async function safelyRecordHistory(deps: InterpretationDependencies, raw: RawHistoryEntry): Promise<HistoryStatus> {
  try {
    return await recordHistory(deps, raw);
  } catch (error) {
    deps.logger.error(`[history] recording failed: ${error instanceof Error ? error.name : "UnknownError"}`);
    return "failed";
  }
}

/**
 * Interprets first (pure, unchanged) and only then, on success, saves it in the history of the
 * registered session user (CA10, CA23), waiting at most the time limit. An invalid interpretation saves nothing.
 */
export function createInterpretationRecorder(deps: InterpretationDependencies) {
  return async (raw: RawHistoryEntry): Promise<InterpretationResponse> => {
    const response = interpretAnalysis(raw.input, raw.config, raw.overrides);
    if (!response.ok) return response;
    const timeoutMs = deps.timeoutMs ?? HISTORY_SAVE_TIMEOUT_MS;
    const onTimeout = () => deps.logger.error("[history] recording timed out");
    const history = await withTimeout(safelyRecordHistory(deps, raw), timeoutMs, "failed" as const, onTimeout);
    return { ...response, history };
  };
}
