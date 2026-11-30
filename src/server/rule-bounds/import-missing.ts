import { and, eq, inArray } from "drizzle-orm";
import { interpretationRules, sanitizeOverrides, type InterpretationOverrides } from "@/reference-data";
import type { Database } from "@/server/db/database";
import { userRuleBound } from "@/server/db/schema";
import { mutateAccount, readOverrides } from "./repository";
import { boundsToRows } from "./rows";

/** Result of the import action: rules added and the resulting account overrides. */
export type ImportedRuleBounds = { added: number; overrides: InterpretationOverrides };

/**
 * Copies the valid browser customizations of rules the account does not customize yet: the
 * account version wins on conflict (CA21). Stale rows of an imported rule are replaced.
 * Returns how many rules were added; running it again adds none.
 */
export function importMissing(db: Database, userId: string, rawOverrides: unknown): Promise<number> {
  const incoming = sanitizeOverrides(interpretationRules, rawOverrides);
  return mutateAccount(db, userId, async (tx) => {
    const current = await readOverrides(tx, userId);
    const missing = Object.entries(incoming).filter(([ruleId]) => current[ruleId] === undefined);
    if (missing.length === 0) return 0;
    const ruleIds = missing.map(([ruleId]) => ruleId);
    await tx.delete(userRuleBound).where(and(eq(userRuleBound.userId, userId), inArray(userRuleBound.ruleId, ruleIds)));
    await tx.insert(userRuleBound).values(missing.flatMap(([ruleId, bounds]) => boundsToRows(userId, ruleId, bounds)));
    return missing.length;
  });
}
