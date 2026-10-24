import { REFERENCE_LAYER_CM } from "../constants";
import { formulaStep, traced } from "../trace";
import type { Interval, Traced } from "../types";

function isWithin(value: number, { min, max }: Interval): boolean {
  return (min === null || value > min) && (max === null || value <= max);
}

/** Finds the clay band whose (min; max] interval contains the given clay percentage. */
export function resolveClayBand<K extends string>(
  clayPercent: number,
  bands: Array<{ key: K; interval: Interval }>,
): K | null {
  return bands.find((band) => isWithin(clayPercent, band.interval))?.key ?? null;
}

/** Ratio between the sampled layer depth and the 20 cm reference layer. */
export function layerFactor(depthCm: number): Traced<number> {
  const factor = depthCm / REFERENCE_LAYER_CM;
  return traced(factor, [
    formulaStep({
      key: "conversions.layerFactor",
      expression: "{p} / {p₀}",
      inputs: [
        { symbol: "p", value: depthCm, unit: "cm" },
        { symbol: "p₀", value: REFERENCE_LAYER_CM, unit: "cm" },
      ],
      result: { symbol: "f_p", value: factor, unit: "none" },
      sourceIds: ["pauletti-motta-2019"],
    }),
  ]);
}
