import type { InterpretationRule } from "../types";
import type { BoundLimits, BoundsIssue } from "./types";

/** Clay bands also select the phosphorus rule and validate the clay field, so they stay fixed. */
export function isEditableRule(rule: InterpretationRule): boolean {
  return rule.attribute !== "clay";
}

/** Upper bound of every class except the last one, which is unbounded above. */
export function upperBoundsOf(rule: InterpretationRule): number[] {
  return rule.classes.slice(0, -1).map((item) => item.interval.max ?? Number.NaN);
}

export function boundLimitsOf(rule: InterpretationRule): BoundLimits {
  if (rule.unit === "pH") return { min: 0, minInclusive: false, max: 14 };
  if (rule.unit === "percent") return { min: 0, max: 100 };
  return { min: 0 };
}

export function isWithinLimits(value: number, limits: BoundLimits): boolean {
  if (!Number.isFinite(value)) return false;
  const aboveMin = limits.minInclusive === false ? value > limits.min : value >= limits.min;
  return aboveMin && (limits.max === undefined || value <= limits.max);
}

function boundIssue(value: number, index: number, bounds: readonly number[], limits: BoundLimits): BoundsIssue[] {
  if (!isWithinLimits(value, limits)) return [{ index, kind: "outOfRange" }];
  const previous = bounds[index - 1];
  if (previous !== undefined && Number.isFinite(previous) && value <= previous) {
    return [{ index, kind: "notAscending" }];
  }
  return [];
}

/** Every problem with a customized bound list for the rule; empty when it can be applied. */
export function findBoundsIssues(rule: InterpretationRule, bounds: readonly number[]): BoundsIssue[] {
  if (bounds.length !== rule.classes.length - 1) return [{ index: null, kind: "wrongCount" }];
  const limits = boundLimitsOf(rule);
  return bounds.flatMap((value, index) => boundIssue(value, index, bounds, limits));
}
