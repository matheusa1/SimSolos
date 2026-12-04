import { AccountError } from "@/server/account/with-account";
import type { Database } from "@/server/db/database";
import { deleteRule, insertUnlessDefault, mutateAccount, readOverrides } from "./repository";
import { parseRuleBounds, parseRuleId } from "./validation";

/** One change of a bounds table: new bounds for a rule, or back to its default. */
export type RuleChange = { ruleId: string; kind: "save"; bounds: readonly number[] } | { ruleId: string; kind: "restore" };

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

function parseChange(raw: unknown): RuleChange {
  if (!isObject(raw)) throw new AccountError("invalid");
  if (raw.kind === "restore") return { ruleId: parseRuleId(raw.ruleId), kind: "restore" };
  if (raw.kind !== "save") throw new AccountError("invalid");
  return { ...parseRuleBounds(raw.ruleId, raw.bounds), kind: "save" };
}

/** The changes of one table, all validated before anything is stored; any invalid one rejects them all. */
export function parseRuleChanges(raw: unknown): RuleChange[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new AccountError("invalid");
  const changes = raw.map(parseChange);
  if (new Set(changes.map((change) => change.ruleId)).size !== changes.length) throw new AccountError("invalid");
  return changes;
}

/** Applies validated changes in one transaction: all of them or none (CA20, CA23). */
export function applyRuleChanges(db: Database, userId: string, changes: readonly RuleChange[]) {
  return mutateAccount(db, userId, async (tx) => {
    for (const change of changes) {
      await deleteRule(tx, userId, change.ruleId);
      if (change.kind === "save") await insertUnlessDefault(tx, userId, change.ruleId, change.bounds);
    }
    return readOverrides(tx, userId);
  });
}
