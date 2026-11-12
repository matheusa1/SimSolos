import type { InterpretationRule } from "../types";
import { findBoundsIssues, isEditableRule, upperBoundsOf } from "./bounds";
import type { InterpretationOverrides } from "./types";

function withBounds(rule: InterpretationRule, bounds: readonly number[]): InterpretationRule {
  return {
    ...rule,
    classes: rule.classes.map((item, index) => ({
      ...item,
      interval: { min: bounds[index - 1] ?? null, max: bounds[index] ?? null },
    })),
  };
}

/** Default rules with the customized bounds applied; rules without an override are returned as-is. */
export function applyOverrides(
  rules: readonly InterpretationRule[],
  overrides: InterpretationOverrides,
): InterpretationRule[] {
  return rules.map((rule) => {
    const bounds = overrides[rule.id];
    return bounds === undefined ? rule : withBounds(rule, bounds);
  });
}

export function sameBounds(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function isNumberList(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item) => typeof item === "number");
}

function validEntry(rule: InterpretationRule, value: unknown): number[] | null {
  if (!isEditableRule(rule) || !isNumberList(value)) return null;
  if (findBoundsIssues(rule, value).length > 0 || sameBounds(value, upperBoundsOf(rule))) return null;
  return value;
}

/** Keeps only applicable overrides from untrusted data (e.g. browser storage); never throws. */
export function sanitizeOverrides(rules: readonly InterpretationRule[], raw: unknown): InterpretationOverrides {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
  const entries = raw as Record<string, unknown>;
  const sanitized: InterpretationOverrides = {};
  for (const rule of rules) {
    const bounds = validEntry(rule, entries[rule.id]);
    if (bounds !== null) sanitized[rule.id] = [...bounds];
  }
  return sanitized;
}
