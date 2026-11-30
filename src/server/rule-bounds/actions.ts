"use server";

import type { InterpretationOverrides } from "@/reference-data";
import { withAccount, type AccountResult } from "@/server/account";
import { importMissing, type ImportedRuleBounds } from "./import-missing";
import { readOverrides, restoreAll, restoreRule, saveRule } from "./repository";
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

export async function restoreRuleBoundsAction(ruleId: unknown): Promise<OverridesResult> {
  return withAccount(({ userId, db }) => restoreRule(db, userId, parseRuleId(ruleId)));
}

export async function restoreAllRuleBoundsAction(): Promise<OverridesResult> {
  return withAccount(({ userId, db }) => restoreAll(db, userId));
}

/** Copies the browser customizations the account lacks; the account wins on conflict (CA21). */
export async function importRuleBoundsAction(rawOverrides: unknown): Promise<AccountResult<ImportedRuleBounds>> {
  return withAccount(async ({ userId, db }) => {
    const added = await importMissing(db, userId, rawOverrides);
    return { added, overrides: await readOverrides(db, userId) };
  });
}
