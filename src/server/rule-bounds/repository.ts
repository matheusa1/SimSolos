import { and, eq } from "drizzle-orm";
import { interpretationRules, sameBounds, upperBoundsOf, type InterpretationOverrides } from "@/reference-data";
import type { Database } from "@/server/db/database";
import { user, userRuleBound } from "@/server/db/schema";
import { boundsToRows, rowsToOverrides } from "./rows";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Executor = Database | Transaction;

const ownedBy = (userId: string) => eq(userRuleBound.userId, userId);
const ownedRule = (userId: string, ruleId: string) => and(ownedBy(userId), eq(userRuleBound.ruleId, ruleId));

/** Current applicable customizations of the account; inapplicable rows are ignored. */
export async function readOverrides(db: Executor, userId: string): Promise<InterpretationOverrides> {
  const rows = await db
    .select({ ruleId: userRuleBound.ruleId, position: userRuleBound.position, upperBound: userRuleBound.upperBound })
    .from(userRuleBound)
    .where(ownedBy(userId))
    .orderBy(userRuleBound.ruleId, userRuleBound.position);
  return rowsToOverrides(rows);
}

/** Runs a change holding the account row lock, so concurrent changes of the same account serialize. */
export function mutateAccount<T>(db: Database, userId: string, change: (tx: Transaction) => Promise<T>) {
  return db.transaction(async (tx) => {
    await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("no key update");
    return change(tx);
  });
}

function isDefault(ruleId: string, bounds: readonly number[]): boolean {
  const rule = interpretationRules.find((item) => item.id === ruleId);
  return rule !== undefined && sameBounds(bounds, upperBoundsOf(rule));
}

export async function deleteRule(tx: Executor, userId: string, ruleId: string): Promise<void> {
  await tx.delete(userRuleBound).where(ownedRule(userId, ruleId));
}

/** Bounds equal to the default are no customization, so nothing is stored for them. */
export async function insertUnlessDefault(tx: Executor, userId: string, ruleId: string, bounds: readonly number[]): Promise<void> {
  if (!isDefault(ruleId, bounds)) await tx.insert(userRuleBound).values(boundsToRows(userId, ruleId, bounds));
}

/**
 * Replaces the rule's bounds atomically; bounds equal to the default remove the customization.
 * Expects bounds already validated against the rule.
 */
export function saveRule(db: Database, userId: string, ruleId: string, bounds: readonly number[]) {
  return mutateAccount(db, userId, async (tx) => {
    await deleteRule(tx, userId, ruleId);
    await insertUnlessDefault(tx, userId, ruleId, bounds);
    return readOverrides(tx, userId);
  });
}

export function restoreRule(db: Database, userId: string, ruleId: string) {
  return mutateAccount(db, userId, async (tx) => {
    await deleteRule(tx, userId, ruleId);
    return readOverrides(tx, userId);
  });
}

export function restoreAll(db: Database, userId: string) {
  return mutateAccount(db, userId, async (tx) => {
    await tx.delete(userRuleBound).where(ownedBy(userId));
    return readOverrides(tx, userId);
  });
}
