import { fillTemplate, formatInterval } from "@/lib/format";
import {
  applyOverrides,
  calculationRules,
  interpretationRules,
  isEditableRule,
  type AttributeKey,
  type CalculationRule,
  type InterpretationOverrides,
  type InterpretationRule,
} from "@/reference-data";
import { common, lookup, references, shortCitations, trace, unitLabel } from "./shared";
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
    pending: rule.needsReview,
    assumption: assumptionText(rule.assumptionKey),
  }));
}

function clayBandLabel(rule: InterpretationRule): string | null {
  const band = rule.conditions.clayBand;
  if (band === undefined) return null;
  return common.clayBands[band];
}

function ruleName(rule: InterpretationRule): string {
  const attribute = common.attributes[rule.attribute];
  const band = clayBandLabel(rule);
  if (band === null) return attribute;
  return fillTemplate(references.editor.clayBandRuleName, { attribute, band });
}

function interpretationRuleView(rule: InterpretationRule, customized: boolean): InterpretationRuleView {
  return {
    id: rule.id,
    attributeLabel: common.attributes[rule.attribute],
    name: ruleName(rule),
    editLabel: fillTemplate(references.editor.openLabel, { rule: ruleName(rule) }),
    methodLabel: lookup(common.methods, rule.method),
    clayBandLabel: clayBandLabel(rule),
    unitLabel: unitLabel(rule.unit),
    sources: shortCitations(rule.sourceIds),
    editable: isEditableRule(rule),
    customized,
    rows: rule.classes.map((cls) => ({
      classKey: cls.classKey,
      status: cls.status,
      interval: formatInterval(cls.interval, rule.unit),
      pending: rule.needsReview && !customized,
    })),
  };
}

/** Blocks of the rules in effect: defaults with the browser's customized bounds applied. */
export function interpretationRuleViews(
  overrides: InterpretationOverrides = {},
  rules: readonly InterpretationRule[] = interpretationRules,
): InterpretationRuleView[] {
  return applyOverrides(rules, overrides).map((rule) => interpretationRuleView(rule, overrides[rule.id] !== undefined));
}

export function attributesWithoutRuleLabels(rules: readonly InterpretationRule[] = interpretationRules): string[] {
  const covered = new Set(rules.map((rule) => rule.attribute));
  return ATTRIBUTES_WITHOUT_RULE.filter((key) => !covered.has(key)).map((key) => common.attributes[key]);
}
