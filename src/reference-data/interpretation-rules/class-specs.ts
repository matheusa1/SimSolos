import type { ClassStatus, InterpretationClass } from "../types";

const PROVISIONAL_NOTE = "Provisional values; check against PAULETTI; MOTTA (2019) table.";

export type ClassSpec = { classKey: string; status: ClassStatus };

/**
 * Builds contiguous (min; max] classes from ascending upper bounds.
 * `upperBounds` has one entry fewer than `specs`; the last class is unbounded above.
 */
export function contiguousClasses(specs: ClassSpec[], upperBounds: number[]): InterpretationClass[] {
  if (upperBounds.length !== specs.length - 1) {
    throw new Error("Expected one upper bound fewer than the number of classes");
  }
  return specs.map((spec, index) => ({
    ...spec,
    interval: { min: upperBounds[index - 1] ?? null, max: upperBounds[index] ?? null },
  }));
}

export const provisional = { needsReview: true, reviewNote: PROVISIONAL_NOTE } as const;

export const fiveLevels: ClassSpec[] = [
  { classKey: "veryLow", status: "attention" },
  { classKey: "low", status: "attention" },
  { classKey: "medium", status: "adequate" },
  { classKey: "high", status: "adequate" },
  { classKey: "veryHigh", status: "adequate" },
];

export const lowMediumHigh = (low: ClassStatus, medium: ClassStatus, high: ClassStatus): ClassSpec[] => [
  { classKey: "low", status: low },
  { classKey: "medium", status: medium },
  { classKey: "high", status: high },
];
