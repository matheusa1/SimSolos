import { clayBands, type ClayBandKey, type InterpretationRule } from "@/reference-data";

import { resolveClayBand } from "../conversions";
import { mergeSteps, traced } from "../trace";
import type { ClassificationStep, Traced, Unit } from "../types";
import { matchClass, selectRule } from "./rule-selection";
import type { Classification, ClassificationRequest, NotClassifiableReason } from "./types";

/** Clay band whose (min; max] interval contains the given clay percentage. */
export function clayBandOf(clayPercent: number): ClayBandKey | null {
  return resolveClayBand(clayPercent, clayBands);
}

function notClassifiable(request: ClassificationRequest, reason: NotClassifiableReason): Classification {
  return {
    attribute: request.attribute,
    value: request.value,
    unit: null,
    classifiable: false,
    reason,
    ruleId: null,
    classKey: null,
    status: null,
    interval: null,
    sourceIds: [],
  };
}

function stepConditions(request: ClassificationRequest): Record<string, string> {
  const conditions: Record<string, string> = {};
  if (request.method !== undefined) conditions.method = request.method;
  if (request.clayBand) conditions.clayBand = request.clayBand;
  return conditions;
}

function classificationStep(
  request: ClassificationRequest,
  classification: Classification,
  stepUnit: Unit | null,
): ClassificationStep {
  return {
    kind: "classification",
    key: `classification.${request.attribute}`,
    attribute: request.attribute,
    value: request.value,
    unit: stepUnit ?? "none",
    ruleId: classification.ruleId,
    interval: classification.interval,
    classKey: classification.classKey,
    status: classification.status,
    conditions: stepConditions(request),
    sourceIds: classification.sourceIds,
  };
}

function evaluate(
  request: ClassificationRequest,
  rules: readonly InterpretationRule[],
): { classification: Classification; stepUnit: Unit | null } {
  const selection = selectRule(request, rules);
  if (!("rule" in selection)) {
    return { classification: notClassifiable(request, selection.reason), stepUnit: selection.candidateUnit };
  }

  const { rule } = selection;
  const matched = matchClass(request.value, rule);
  if (!matched) {
    return { classification: notClassifiable(request, "noMatchingInterval"), stepUnit: rule.unit };
  }

  return {
    classification: {
      attribute: request.attribute,
      value: request.value,
      unit: rule.unit,
      classifiable: true,
      reason: null,
      ruleId: rule.id,
      classKey: matched.classKey,
      status: matched.status,
      interval: matched.interval,
      sourceIds: rule.sourceIds,
    },
    stepUnit: rule.unit,
  };
}

/**
 * Classifies one value against the rule matching its attribute (and method/clay band).
 * Never falls back to a nearest band or interval; throws when the reference data is ambiguous.
 */
export function classifyAttribute(
  request: ClassificationRequest,
  rules: readonly InterpretationRule[],
): Traced<Classification> {
  const { classification, stepUnit } = evaluate(request, rules);
  return traced(classification, [classificationStep(request, classification, stepUnit)]);
}

export function classifyAll(
  requests: readonly ClassificationRequest[],
  rules: readonly InterpretationRule[],
): Traced<Classification[]> {
  const results = requests.map((request) => classifyAttribute(request, rules));
  return traced(
    results.map((result) => result.value),
    mergeSteps(...results),
  );
}
