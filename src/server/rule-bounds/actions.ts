"use server";

import type { InterpretationOverrides } from "@/reference-data";
import { assertExpectedUser, withAccount, type AccountResult } from "@/server/account";
import { importMissing, type ImportedRuleBounds } from "./import-missing";
import { readOverrides, restoreAll, restoreRule, saveRule } from "./repository";
import { applyRuleChanges, parseRuleChanges } from "./rule-changes";
import { parseRuleBounds, parseRuleId } from "./validation";

type OverridesResult = AccountResult<InterpretationOverrides>;

/** Customized bounds of the session account (CA20). */
export async function getRuleBoundsAction(): Promise<OverridesResult> {
  return withAccount(({ userId, db }) => readOverrides(db, userId));
}

/** Invalid input is "invalid" and stores nothing; default bounds remove the customization. */
export async function saveRuleBoundsAction(ruleId: unknown, bounds: unknown): Promise<OverridesResult> {
  return withAccount(({ userId, db }) => {
    const parsed = parseRuleBounds(ruleId, bounds);
    return saveRule(db, userId, parsed.ruleId, parsed.bounds);
  });
}

/** Every change of one table at once (all validated first, one transaction): all saved or none (CA20, CA23). */
export async function saveRuleTableAction(rawChanges: unknown): Promise<OverridesResult> {
  return withAccount(({ userId, db }) => applyRuleChanges(db, userId, parseRuleChanges(rawChanges)));
}

export async function restoreRuleBoundsAction(ruleId: unknown): Promise<OverridesResult> {
  return withAccount(({ userId, db }) => restoreRule(db, userId, parseRuleId(ruleId)));
}

export async function restoreAllRuleBoundsAction(): Promise<OverridesResult> {
  return withAccount(({ userId, db }) => restoreAll(db, userId));
}

/**
 * Copies the browser customizations the account lacks, only into the account the user was asked
 * about; the account version wins on conflict (CA21).
 */
export async function importRuleBoundsAction(rawOverrides: unknown, expectedUserId: unknown): Promise<AccountResult<ImportedRuleBounds>> {
  return withAccount(async ({ userId, db }) => {
    assertExpectedUser(expectedUserId, userId);
    const added = await importMissing(db, userId, rawOverrides);
    return { added, overrides: await readOverrides(db, userId) };
  });
}
