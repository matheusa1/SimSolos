import type { InterpretationClass, InterpretationRule } from "@/reference-data";

import { resolveClayBand } from "../conversions";
import type { Unit } from "../types";
import type { ClassificationRequest, NotClassifiableReason } from "./types";

export type RuleSelection =
  | { rule: InterpretationRule }
  | { reason: NotClassifiableReason; candidateUnit: Unit | null };

export function selectRule(request: ClassificationRequest, rules: readonly InterpretationRule[]): RuleSelection {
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
export function matchClass(value: number, rule: InterpretationRule): InterpretationClass | undefined {
  const classKey = resolveClayBand(
    value,
    rule.classes.map((entry) => ({ key: entry.classKey, interval: entry.interval })),
  );
  return rule.classes.find((entry) => entry.classKey === classKey);
}
