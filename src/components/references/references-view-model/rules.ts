import {
  calculationRules,
  interpretationRules,
  type AttributeKey,
  type CalculationRule,
  type InterpretationRule,
} from "@/reference-data";
import { common, lookup, references, shortCitations, trace } from "./shared";
import type { CalculationRuleRow } from "./types";

/** Input attributes the app accepts but for which no interpretation rule was adopted. */
const ATTRIBUTES_WITHOUT_RULE: readonly AttributeKey[] = ["sand", "silt"];

function assumptionText(key: string | undefined): string | null {
  if (key === undefined) return null;
  return lookup(trace.assumptions, key);
}

export function calculationRuleRows(rules: readonly CalculationRule[] = calculationRules): CalculationRuleRow[] {
  return rules.map((rule) => ({
    id: rule.id,
    label: references.calculationRules[rule.id],
    formula: rule.formula,
    sources: shortCitations(rule.sourceIds),
    pending: rule.needsReview,
    assumption: assumptionText(rule.assumptionKey),
  }));
}

export function attributesWithoutRuleLabels(rules: readonly InterpretationRule[] = interpretationRules): string[] {
  const covered = new Set(rules.map((rule) => rule.attribute));
  return ATTRIBUTES_WITHOUT_RULE.filter((key) => !covered.has(key)).map((key) => common.attributes[key]);
}
