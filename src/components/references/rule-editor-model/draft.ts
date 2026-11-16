import { formatNumber } from "@/lib/format";
import { upperBoundsOf, type InterpretationRule } from "@/reference-data";

/** Text typed in each bound field of the editor, in bound order. */
export type RuleDraft = { ruleId: string; values: string[] };

/** Draft from the rule currently in effect (default or customized), typed the pt-BR way. */
export function createRuleDraft(rule: InterpretationRule): RuleDraft {
  return { ruleId: rule.id, values: upperBoundsOf(rule).map((bound) => formatNumber(bound, "none")) };
}

export function setDraftValue(draft: RuleDraft, index: number, value: string): RuleDraft {
  return { ...draft, values: draft.values.map((current, position) => (position === index ? value : current)) };
}
