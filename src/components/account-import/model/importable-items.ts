import { sameName, type SavedMapping } from "@/components/analysis/csv-import/model/saved-mappings";
import type { InterpretationOverrides } from "@/reference-data";
import { withinLimits } from "@/server/templates/template-input";

/** CSV templates and customized bounds, from this browser or from the account. */
export type ImportData = { templates: readonly SavedMapping[]; overrides: InterpretationOverrides };

/** Identifies items regardless of content: normalized template names and rule ids. */
export type ItemKeys = { templates: readonly string[]; rules: readonly string[] };

/** Same normalization as `sameName`. */
const templateKey = (name: string) => name.trim().toLowerCase();

export const keysOf = ({ templates, overrides }: ImportData): ItemKeys => ({
  templates: templates.map((saved) => templateKey(saved.name)),
  rules: Object.keys(overrides),
});

export const isEmptyData = ({ templates, overrides }: ImportData): boolean =>
  templates.length === 0 && Object.keys(overrides).length === 0;

const inAccount = (account: ImportData, name: string) => account.templates.some((saved) => sameName(saved.name, name));

/** The browser items the account has, under the same name or rule id. */
export function keysInAccount(browser: ImportData, account: ImportData): ItemKeys {
  return keysOf({
    templates: browser.templates.filter((saved) => inAccount(account, saved.name)),
    overrides: Object.fromEntries(Object.entries(browser.overrides).filter(([ruleId]) => account.overrides[ruleId] !== undefined)),
  });
}

/**
 * What to ask about (CA21): browser items the server would keep, missing from the account and
 * unknown to it. `known` holds what the account already had or was offered and accepted, so an
 * item later deleted from the account is not asked about again: only new browser items are.
 * `browser` must be sanitized data, as the browser stores read it.
 */
export function offerOf(browser: ImportData, account: ImportData, known: ItemKeys): ImportData {
  const isNewTemplate = ({ name }: SavedMapping) => !inAccount(account, name) && !known.templates.includes(templateKey(name));
  const isNewRule = (ruleId: string) => account.overrides[ruleId] === undefined && !known.rules.includes(ruleId);
  return {
    templates: browser.templates.filter((saved) => withinLimits(saved) && isNewTemplate(saved)),
    overrides: Object.fromEntries(Object.entries(browser.overrides).filter(([ruleId]) => isNewRule(ruleId))),
  };
}
