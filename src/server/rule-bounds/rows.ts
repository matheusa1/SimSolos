import { interpretationRules, sanitizeOverrides, type InterpretationOverrides } from "@/reference-data";

export type BoundRow = { ruleId: string; position: number; upperBound: number };

/** Groups rows by rule, each bound at its position; gaps become holes that sanitizing rejects. */
function groupByRule(rows: readonly BoundRow[]): Record<string, unknown[]> {
  const grouped: Record<string, unknown[]> = {};
  for (const { ruleId, position, upperBound } of rows) {
    (grouped[ruleId] ??= [])[position] = upperBound;
  }
  return Object.fromEntries(Object.entries(grouped).map(([ruleId, bounds]) => [ruleId, Array.from(bounds)]));
}

/** Only the stored rules that still apply to the current reference data. */
export function rowsToOverrides(rows: readonly BoundRow[]): InterpretationOverrides {
  return sanitizeOverrides(interpretationRules, groupByRule(rows));
}

export function boundsToRows(userId: string, ruleId: string, bounds: readonly number[]) {
  return bounds.map((upperBound, position) => ({ userId, ruleId, position, upperBound }));
}
