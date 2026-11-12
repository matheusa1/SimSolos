import { applyOverrides, interpretationRules, type InterpretationOverrides, type InterpretationRule } from "@/reference-data";

export function defaultRuleOf(ruleId: string): InterpretationRule | null {
  return interpretationRules.find((rule) => rule.id === ruleId) ?? null;
}

/** The rule as currently applied: default bounds or the browser's customized ones. */
export function effectiveRuleOf(ruleId: string, overrides: InterpretationOverrides): InterpretationRule | null {
  return applyOverrides(interpretationRules, overrides).find((rule) => rule.id === ruleId) ?? null;
}
