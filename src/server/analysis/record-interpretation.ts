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

/**
 * `skipped`: guest or anonymous (CA02); `failed`: account unavailable, the save failed (CA12, CA23) or
 * the client asked not to save because it could not load the customizations of the account.
 */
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

/**
 * The client tells for whom it prepared the bounds (null: this browser). It can only reduce
 * persistence: when given, anything else than the session user's id saves nothing (CA18, CA23).
 */
const preparedFor = (expectedUserId: unknown, userId: string): boolean => expectedUserId === undefined || expectedUserId === userId;

type Recording = { raw: RawHistoryEntry; expectedUserId: unknown };

async function recordHistory(deps: InterpretationDependencies, { raw, expectedUserId }: Recording): Promise<HistoryStatus> {
  const entry = parseHistoryEntry({ ...raw, sampleLabel: labelForHistory(raw.sampleLabel) });
  if (!entry) {
    deps.logger.error("[history] interpreted analysis is not a valid history entry");
    return "failed";
  }
  const saved = await deps.runForAccount(async ({ userId, db }) => {
    if (!preparedFor(expectedUserId, userId)) return false;
    await deps.save(db, userId, entry);
    return true;
  });
  if (saved.ok) return saved.data ? "saved" : "failed";
  return saved.reason === "unauthenticated" ? "skipped" : "failed";
}

/** History problems never reach the interpretation: they only turn into the `failed` status. */
async function safelyRecordHistory(deps: InterpretationDependencies, recording: Recording): Promise<HistoryStatus> {
  try {
    return await recordHistory(deps, recording);
  } catch (error) {
    deps.logger.error(`[history] recording failed: ${error instanceof Error ? error.name : "UnknownError"}`);
    return "failed";
  }
}

/**
 * What the client sends. `skipHistory` and `expectedUserId` come from the client, so they can only
 * reduce persistence: exactly `true` saves nothing; an expected user other than the session's saves nothing.
 * `location` travels with the raw entry: it is validated by `parseHistoryEntry` and checked against the
 * linked property by the save, so a rejected point also ends as `failed` (CA10).
 */
export type InterpretationRequest = RawHistoryEntry & { skipHistory?: unknown; expectedUserId?: unknown };

/**
 * Interprets first (pure, unchanged) and only then, on success, saves it in the history of the
 * registered session user (CA10, CA23), waiting at most the time limit. An invalid interpretation saves nothing.
 */
export function createInterpretationRecorder(deps: InterpretationDependencies) {
  return async ({ skipHistory, expectedUserId, ...raw }: InterpretationRequest): Promise<InterpretationResponse> => {
    const response = interpretAnalysis(raw.input, raw.config, raw.overrides);
    if (!response.ok) return response;
    if (skipHistory === true) return { ...response, history: "failed" };
    const timeoutMs = deps.timeoutMs ?? HISTORY_SAVE_TIMEOUT_MS;
    const onTimeout = () => deps.logger.error("[history] recording timed out");
    const history = await withTimeout(safelyRecordHistory(deps, { raw, expectedUserId }), timeoutMs, "failed" as const, onTimeout);
    return { ...response, history };
  };
}
