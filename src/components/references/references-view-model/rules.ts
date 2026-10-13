import { formatInterval } from "@/lib/format";
import {
  calculationRules,
  interpretationRules,
  type AttributeKey,
  type CalculationRule,
  type InterpretationRule,
} from "@/reference-data";
import { common, lookup, references, reviewState, shortCitations, trace, unitLabel } from "./shared";
import type { CalculationRuleRow, InterpretationRuleView } from "./types";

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
    review: reviewState(rule.needsReview),
    assumption: assumptionText(rule.assumptionKey),
  }));
}

function clayBandLabel(rule: InterpretationRule): string | null {
  const band = rule.conditions.clayBand;
  if (band === undefined) return null;
  return common.clayBands[band];
}

export function interpretationRuleViews(
  rules: readonly InterpretationRule[] = interpretationRules,
): InterpretationRuleView[] {
  return rules.map((rule) => ({
    id: rule.id,
    attributeLabel: common.attributes[rule.attribute],
    methodLabel: lookup(common.methods, rule.method),
    clayBandLabel: clayBandLabel(rule),
    unitLabel: unitLabel(rule.unit),
    sources: shortCitations(rule.sourceIds),
    review: reviewState(rule.needsReview),
    rows: rule.classes.map((cls) => ({
      classKey: cls.classKey,
      status: cls.status,
      interval: formatInterval(cls.interval, rule.unit),
    })),
  }));
}

export function attributesWithoutRuleLabels(rules: readonly InterpretationRule[] = interpretationRules): string[] {
  const covered = new Set(rules.map((rule) => rule.attribute));
  return ATTRIBUTES_WITHOUT_RULE.filter((key) => !covered.has(key)).map((key) => common.attributes[key]);
}
