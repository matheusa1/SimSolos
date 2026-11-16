import type { InterpretationRule } from "../types";
import type { Unit } from "@/agronomy/types";
import type { BoundDecimals, BoundLimits, BoundsIssue } from "./types";

const DECIMALS_BY_UNIT: Partial<Record<Unit, BoundDecimals>> = { "cmolc/dm3": 2 };
const DEFAULT_DECIMALS: BoundDecimals = 1;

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

export function boundDecimalsOf(rule: InterpretationRule): BoundDecimals {
  return DECIMALS_BY_UNIT[rule.unit] ?? DEFAULT_DECIMALS;
}

export function hasAtMostDecimals(value: number, decimals: BoundDecimals): boolean {
  const scaled = value * 10 ** decimals;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
}

export function isWithinLimits(value: number, limits: BoundLimits): boolean {
  if (!Number.isFinite(value)) return false;
  const aboveMin = limits.minInclusive === false ? value > limits.min : value >= limits.min;
  return aboveMin && (limits.max === undefined || value <= limits.max);
}

type BoundRules = { limits: BoundLimits; decimals: BoundDecimals };

function boundIssue(value: number, index: number, bounds: readonly number[], rules: BoundRules): BoundsIssue[] {
  if (!isWithinLimits(value, rules.limits)) return [{ index, kind: "outOfRange" }];
  if (!hasAtMostDecimals(value, rules.decimals)) return [{ index, kind: "tooManyDecimals" }];
  const previous = bounds[index - 1];
  if (previous !== undefined && Number.isFinite(previous) && value <= previous) {
    return [{ index, kind: "notAscending" }];
  }
  return [];
}

/** Every problem with a customized bound list for the rule; empty when it can be applied. */
export function findBoundsIssues(rule: InterpretationRule, bounds: readonly number[]): BoundsIssue[] {
  if (bounds.length !== rule.classes.length - 1) return [{ index: null, kind: "wrongCount" }];
  const rules = { limits: boundLimitsOf(rule), decimals: boundDecimalsOf(rule) };
  return bounds.flatMap((value, index) => boundIssue(value, index, bounds, rules));
}
