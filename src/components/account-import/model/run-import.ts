import { withTimeout } from "@/lib/with-timeout";
import type { InterpretationOverrides } from "@/reference-data";
import type { ImportedRuleBounds } from "@/server/rule-bounds/import-missing";
import type { AccountFailure, AccountResult } from "@/server/account/with-account";
import { MAX_IMPORT_SIZE } from "@/server/templates/template-input";
import type { SavedMapping } from "@/components/analysis/csv-import/model/saved-mappings";
import type { ImportData } from "./importable-items";

/** The import Server Actions; `expectedUserId` is the account the user was asked about. */
export type ImportPort = {
  importTemplates: (templates: SavedMapping[], expectedUserId: string) => Promise<AccountResult<number>>;
  importRules: (overrides: InterpretationOverrides, expectedUserId: string) => Promise<AccountResult<ImportedRuleBounds>>;
};

/** How many items the account actually received. */
export type ImportedCounts = { templates: number; rules: number };

/** On failure, `added` is what the requests answered before it copied; the failed one may have copied more. */
export type ImportOutcome = { ok: true; added: ImportedCounts } | { ok: false; reason: AccountFailure; added: ImportedCounts };

export type ImportRun = {
  port: ImportPort;
  data: ImportData;
  userId: string;
  /** False once the account asked is no longer the one on screen. */
  isCurrent: () => boolean;
  timeoutMs: number;
};

export const NOTHING_COPIED: ImportedCounts = { templates: 0, rules: 0 };

export const addCounts = (total: ImportedCounts, { templates = 0, rules = 0 }: Partial<ImportedCounts>): ImportedCounts => ({
  templates: total.templates + templates,
  rules: total.rules + rules,
});

type Step = () => Promise<AccountResult<Partial<ImportedCounts>>>;

const UNAVAILABLE = { ok: false, reason: "unavailable" } as const;

/** A thrown error or a request past the time limit is "unavailable": never waits forever (CA23). */
const safely = <T>(request: Promise<AccountResult<T>>, ms: number): Promise<AccountResult<T>> =>
  withTimeout<AccountResult<T>>(request.catch(() => UNAVAILABLE), ms, UNAVAILABLE);

function chunksOf<T>(list: readonly T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(list.length / size) }, (_, index) => list.slice(index * size, (index + 1) * size));
}

function templateSteps({ port, data, userId, timeoutMs }: ImportRun): Step[] {
  return chunksOf(data.templates, MAX_IMPORT_SIZE).map((chunk) => async () => {
    const result = await safely(port.importTemplates(chunk, userId), timeoutMs);
    return result.ok ? { ok: true, data: { templates: result.data } } : result;
  });
}

function ruleSteps({ port, data, userId, timeoutMs }: ImportRun): Step[] {
  if (Object.keys(data.overrides).length === 0) return [];
  const step: Step = async () => {
    const result = await safely(port.importRules(data.overrides, userId), timeoutMs);
    return result.ok ? { ok: true, data: { rules: result.data.added } } : result;
  };
  return [step];
}

/**
 * Sends the items in requests the server accepts, stopping at the first refusal. The server
 * import is idempotent, so retrying is safe. Null when the account changed meanwhile: nothing
 * else is sent and the result must be ignored.
 */
export async function runImport(run: ImportRun): Promise<ImportOutcome | null> {
  let added: ImportedCounts = NOTHING_COPIED;
  for (const step of [...templateSteps(run), ...ruleSteps(run)]) {
    const result = await step();
    if (!run.isCurrent()) return null;
    if (!result.ok) return { ...result, added };
    added = addCounts(added, result.data);
  }
  return { ok: true, added };
}
