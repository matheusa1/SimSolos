import { findBoundsIssues, interpretationRules, isEditableRule, type InterpretationRule } from "@/reference-data";
import { AccountError } from "@/server/account/with-account";

export type RuleBounds = { ruleId: string; bounds: number[] };

function editableRule(ruleId: unknown): InterpretationRule {
  const rule = interpretationRules.find((item) => item.id === ruleId);
  if (rule === undefined || !isEditableRule(rule)) throw new AccountError("invalid");
  return rule;
}

function isNumberList(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item) => typeof item === "number");
}

/** Id of a customizable rule sent by the client; anything else is "invalid". */
export function parseRuleId(ruleId: unknown): string {
  return editableRule(ruleId).id;
}

/** Bounds sent by the client for a rule, with the same rules as the browser editor. */
export function parseRuleBounds(ruleId: unknown, bounds: unknown): RuleBounds {
  const rule = editableRule(ruleId);
  if (!isNumberList(bounds) || findBoundsIssues(rule, bounds).length > 0) throw new AccountError("invalid");
  return { ruleId: rule.id, bounds: [...bounds] };
}
