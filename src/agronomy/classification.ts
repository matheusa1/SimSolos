import {
  clayBands,
  type AttributeKey,
  type ClassStatus,
  type ClayBandKey,
  type InterpretationClass,
  type InterpretationRule,
  type SourceId,
} from "@/reference-data";

import { resolveClayBand } from "./conversions";
import { mergeSteps, noteStep, traced } from "./trace";
import type { ClassificationStep, Interval, NoteStep, Traced, Unit } from "./types";

export type ClassificationRequest = {
  attribute: AttributeKey;
  value: number;
  clayBand?: ClayBandKey | null;
  method?: string;
};

export type NotClassifiableReason = "noRule" | "missingCondition" | "noMatchingInterval";

export type Classification = {
  attribute: AttributeKey;
  value: number;
  /** Rule unit; null when not classifiable. */
  unit: Unit | null;
  classifiable: boolean;
  reason: NotClassifiableReason | null;
  ruleId: string | null;
  classKey: string | null;
  status: ClassStatus | null;
  interval: Interval | null;
  sourceIds: SourceId[];
};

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

type RuleSelection =
  | { rule: InterpretationRule }
  | { reason: NotClassifiableReason; candidateUnit: Unit | null };

function selectRule(request: ClassificationRequest, rules: readonly InterpretationRule[]): RuleSelection {
  const candidates = rules.filter(
    (rule) =>
      rule.attribute === request.attribute &&
      (request.method === undefined || rule.method === request.method),
  );
  const clayBand = request.clayBand ?? null;
  const matching = candidates.filter((rule) => {
    const required = rule.conditions.clayBand;
    return required === undefined || required === clayBand;
  });
  if (matching.length > 1) {
    const ids = matching.map((rule) => rule.id).join(", ");
    throw new Error(`Ambiguous interpretation rules for "${request.attribute}": ${ids}`);
  }

  const [rule] = matching;
  if (rule) return { rule };

  const requiresClayBand = candidates.some((candidate) => candidate.conditions.clayBand !== undefined);
  if (requiresClayBand && clayBand === null) {
    return { reason: "missingCondition", candidateUnit: candidates[0]?.unit ?? null };
  }
  return { reason: "noRule", candidateUnit: null };
}

/** Reuses the generic (min; max] interval lookup; never falls back to the nearest class. */
function matchClass(value: number, rule: InterpretationRule): InterpretationClass | undefined {
  const classKey = resolveClayBand(
    value,
    rule.classes.map((entry) => ({ key: entry.classKey, interval: entry.interval })),
  );
  return rule.classes.find((entry) => entry.classKey === classKey);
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

export type OutOfTargetItem =
  | { attribute: AttributeKey; reason: "attentionClass"; value: number; classKey: string; unit: Unit }
  | { attribute: "baseSaturation"; reason: "belowTarget"; value: number; target: number; unit: "percent" };

function outOfTargetNote(item: OutOfTargetItem): NoteStep {
  if (item.reason === "belowTarget") {
    return noteStep("outOfTarget.belowTarget", { value: item.value, target: item.target });
  }
  return noteStep("outOfTarget.attentionClass", {
    attribute: item.attribute,
    classKey: item.classKey,
    value: item.value,
  });
}

function attentionItem(classification: Classification): OutOfTargetItem[] {
  const { classifiable, status, classKey, unit } = classification;
  if (!classifiable || status !== "attention" || classKey === null || unit === null) return [];
  return [{ attribute: classification.attribute, reason: "attentionClass", value: classification.value, classKey, unit }];
}

/**
 * Lists base saturation below target (first) followed by every attention class, in input order.
 * Base saturation already flagged below target is not repeated as an attention class.
 */
export function findOutOfTarget(
  classifications: readonly Classification[],
  baseSaturation: { value: number | null; target: number },
): Traced<OutOfTargetItem[]> {
  const { value, target } = baseSaturation;
  const belowTarget: OutOfTargetItem[] =
    value !== null && value < target
      ? [{ attribute: "baseSaturation", reason: "belowTarget", value, target, unit: "percent" }]
      : [];
  const attentionItems = classifications
    .filter((classification) => belowTarget.length === 0 || classification.attribute !== "baseSaturation")
    .flatMap(attentionItem);
  const items = [...belowTarget, ...attentionItems];
  return traced(items, items.map(outOfTargetNote));
}
