import { clayBands } from "./clay-bands";
import type { ClassStatus, ClayBandKey, InterpretationClass, InterpretationRule } from "./types";

const PROVISIONAL_NOTE = "Provisional values; check against PAULETTI; MOTTA (2019) table.";

type ClassSpec = { classKey: string; status: ClassStatus };

/**
 * Builds contiguous (min; max] classes from ascending upper bounds.
 * `upperBounds` has one entry fewer than `specs`; the last class is unbounded above.
 */
function contiguousClasses(specs: ClassSpec[], upperBounds: number[]): InterpretationClass[] {
  if (upperBounds.length !== specs.length - 1) {
    throw new Error("Expected one upper bound fewer than the number of classes");
  }
  return specs.map((spec, index) => ({
    ...spec,
    interval: { min: upperBounds[index - 1] ?? null, max: upperBounds[index] ?? null },
  }));
}

const provisional = { needsReview: true, reviewNote: PROVISIONAL_NOTE } as const;

const fiveLevels: ClassSpec[] = [
  { classKey: "veryLow", status: "attention" },
  { classKey: "low", status: "attention" },
  { classKey: "medium", status: "adequate" },
  { classKey: "high", status: "adequate" },
  { classKey: "veryHigh", status: "adequate" },
];

const lowMediumHigh = (low: ClassStatus, medium: ClassStatus, high: ClassStatus): ClassSpec[] => [
  { classKey: "low", status: low },
  { classKey: "medium", status: medium },
  { classKey: "high", status: high },
];

const phosphorusUpperBounds: Record<ClayBandKey, number[]> = {
  lte15: [6, 12, 18, 25],
  gt15lte35: [5, 10, 15, 20],
  gt35lte60: [3, 5, 8, 12],
  gt60: [2, 3, 4, 6],
};

const phosphorusRules: InterpretationRule[] = clayBands.map((band) => ({
  id: `phosphorus-mehlich1-${band.key}`,
  attribute: "phosphorus",
  unit: "mg/dm3",
  method: "mehlich1",
  conditions: { clayBand: band.key },
  classes: contiguousClasses(fiveLevels, phosphorusUpperBounds[band.key]),
  sourceIds: ["sousa-lobato-2004"],
  ...provisional,
}));

export const interpretationRules: InterpretationRule[] = [
  {
    id: "ph-cacl2",
    attribute: "phCaCl2",
    unit: "pH",
    method: "cacl2",
    conditions: {},
    classes: contiguousClasses(
      [
        { classKey: "veryHighAcidity", status: "attention" },
        { classKey: "highAcidity", status: "attention" },
        { classKey: "mediumAcidity", status: "adequate" },
        { classKey: "lowAcidity", status: "adequate" },
        { classKey: "veryLowAcidity", status: "adequate" },
      ],
      [4.3, 5.0, 5.5, 6.0],
    ),
    sourceIds: ["raij-1997"],
    ...provisional,
  },
  ...phosphorusRules,
  {
    id: "potassium",
    attribute: "potassium",
    unit: "cmolc/dm3",
    method: "mehlich1",
    conditions: {},
    classes: contiguousClasses(fiveLevels, [0.06, 0.12, 0.21, 0.45]),
    sourceIds: ["pauletti-motta-2019"],
    ...provisional,
  },
  {
    id: "calcium",
    attribute: "calcium",
    unit: "cmolc/dm3",
    method: "kcl",
    conditions: {},
    classes: contiguousClasses(lowMediumHigh("attention", "adequate", "adequate"), [2, 4]),
    sourceIds: ["pauletti-motta-2019"],
    ...provisional,
  },
  {
    id: "magnesium",
    attribute: "magnesium",
    unit: "cmolc/dm3",
    method: "kcl",
    conditions: {},
    classes: contiguousClasses(lowMediumHigh("attention", "adequate", "adequate"), [0.5, 1.0]),
    sourceIds: ["pauletti-motta-2019"],
    ...provisional,
  },
  {
    id: "carbon",
    attribute: "carbon",
    unit: "g/dm3",
    method: "walkley-black",
    conditions: {},
    classes: contiguousClasses(lowMediumHigh("attention", "adequate", "adequate"), [8, 14]),
    sourceIds: ["pauletti-motta-2019"],
    ...provisional,
  },
  {
    id: "aluminum",
    attribute: "aluminum",
    unit: "cmolc/dm3",
    method: "kcl",
    conditions: {},
    classes: contiguousClasses(lowMediumHigh("adequate", "attention", "attention"), [0.2, 0.5]),
    sourceIds: ["pauletti-motta-2019"],
    ...provisional,
  },
  {
    id: "potential-acidity",
    attribute: "potentialAcidity",
    unit: "cmolc/dm3",
    method: "smp",
    conditions: {},
    classes: contiguousClasses(lowMediumHigh("adequate", "adequate", "attention"), [2.5, 5.0]),
    sourceIds: ["pauletti-motta-2019"],
    ...provisional,
  },
  {
    id: "base-saturation",
    attribute: "baseSaturation",
    unit: "percent",
    method: "calculated",
    conditions: {},
    classes: contiguousClasses(fiveLevels, [25, 50, 70, 90]),
    sourceIds: ["raij-1997"],
    ...provisional,
  },
  {
    id: "aluminum-saturation",
    attribute: "aluminumSaturation",
    unit: "percent",
    method: "calculated",
    conditions: {},
    classes: contiguousClasses(
      [
        { classKey: "low", status: "adequate" },
        { classKey: "medium", status: "attention" },
        { classKey: "high", status: "attention" },
        { classKey: "veryHigh", status: "attention" },
      ],
      [15, 35, 50],
    ),
    sourceIds: ["raij-1997"],
    ...provisional,
  },
  {
    id: "clay",
    attribute: "clay",
    unit: "percent",
    method: "pipette",
    conditions: {},
    classes: clayBands.map((band) => ({ classKey: band.key, interval: band.interval, status: "adequate" })),
    sourceIds: ["pauletti-motta-2019"],
    ...provisional,
  },
];
