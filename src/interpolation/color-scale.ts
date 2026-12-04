import { clayBandOf } from "@/agronomy/classification";
import type { Unit } from "@/agronomy/types";
import { interpretationRules, type AttributeKey, type ClayBandKey, type InterpretationRule } from "@/reference-data";

export type ScaleClass = { classKey: string; min: number | null; max: number | null; color: string };

/** Fixed class scale of one element: same color means the same level across properties. */
export type ColorScale = {
  element: string;
  unit: Unit;
  classes: ScaleClass[];
  /** Lower bounds of the classes from the 2nd on (MapLibre `step` stops). */
  cutoffs: number[];
  /** One more entry than `cutoffs`. */
  colors: string[];
};

/** Form field -> attribute of the default interpretation rules. */
const ELEMENT_ATTRIBUTE: Record<string, AttributeKey> = {
  phosphorus: "phosphorus",
  phCaCl2: "phCaCl2",
  potassium: "potassium",
  calcium: "calcium",
  magnesium: "magnesium",
  carbon: "carbon",
  aluminum: "aluminum",
  potentialAcidity: "potentialAcidity",
  clayPercent: "clay",
};

export const SCALE_ELEMENTS: readonly string[] = Object.keys(ELEMENT_ATTRIBUTE);

export function hasScale(element: string): boolean {
  return element in ELEMENT_ATTRIBUTE;
}

/** Sequential light-to-dark ramps by class count; same position, same color. */
const RAMPS: Record<number, string[]> = {
  3: ["#fde68a", "#f59e0b", "#92400e"],
  4: ["#fef3c7", "#fbbf24", "#d97706", "#78350f"],
  5: ["#fef3c7", "#fcd34d", "#f59e0b", "#b45309", "#78350f"],
};

/** Phosphorus without clay data uses the medium-texture band (15-35%), the middle of the scale. */
const DEFAULT_CLAY_BAND: ClayBandKey = "gt15lte35";

function pickRule(attribute: AttributeKey, meanClayPercent: number | null): InterpretationRule | undefined {
  const candidates = interpretationRules.filter((rule) => rule.attribute === attribute);
  if (attribute !== "phosphorus") return candidates[0];
  const band = (meanClayPercent === null ? null : clayBandOf(meanClayPercent)) ?? DEFAULT_CLAY_BAND;
  return candidates.find((rule) => rule.conditions.clayBand === band);
}

export function buildColorScale(element: string, meanClayPercent: number | null): ColorScale | null {
  const attribute = ELEMENT_ATTRIBUTE[element];
  const rule = attribute && pickRule(attribute, meanClayPercent);
  const ramp = rule && RAMPS[rule.classes.length];
  if (!rule || !ramp) return null;
  const classes = rule.classes.map((cls, index) => ({
    classKey: cls.classKey,
    min: cls.interval.min,
    max: cls.interval.max,
    color: ramp[index] as string,
  }));
  const cutoffs = classes.slice(1).map((cls) => cls.min as number);
  return { element, unit: rule.unit, classes, cutoffs, colors: ramp };
}

/** Classification uses (min; max]; MapLibre `step` uses [stop; next). The nudge aligns them on a cutoff. */
const CUTOFF_NUDGE = 1e-9;

export type StepExpression = readonly (string | number | readonly string[])[];

export function stepExpression(scale: ColorScale): StepExpression {
  const stops = scale.cutoffs.flatMap((cutoff, i) => [cutoff + CUTOFF_NUDGE, scale.colors[i + 1] as string]);
  return ["step", ["get", "value"], scale.colors[0] as string, ...stops];
}

/** Class of a value, with the same (min; max] convention as the agronomy classification. */
export function classAt(scale: ColorScale, value: number): ScaleClass {
  const found = scale.classes.find((cls) => (cls.min === null || value > cls.min) && (cls.max === null || value <= cls.max));
  return found ?? (scale.classes[0] as ScaleClass);
}
