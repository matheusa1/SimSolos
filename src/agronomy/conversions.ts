import { POTASSIUM_MG_PER_CMOLC, REFERENCE_LAYER_CM } from "./constants";
import { formulaStep, noteStep, traced } from "./trace";
import type { CalculationStep, Interval, Operand, Traced } from "./types";

export type PotassiumUnit = "cmolc/dm3" | "mg/dm3";

export function convertPotassiumToCmolc(value: number, unit: PotassiumUnit): Traced<number> {
  if (unit === "cmolc/dm3") {
    return traced(value, []);
  }

  const converted = value / POTASSIUM_MG_PER_CMOLC;
  return traced(converted, [
    formulaStep({
      key: "conversions.potassium",
      expression: "{K} / {f}",
      inputs: [
        { symbol: "K", value, unit: "mg/dm3" },
        { symbol: "f", value: POTASSIUM_MG_PER_CMOLC, unit: "none" },
      ],
      result: { symbol: "K⁺", value: converted, unit: "cmolc/dm3" },
      sourceIds: ["sobral-2015"],
    }),
  ]);
}

type CalciumMagnesiumField = "calcium" | "magnesium" | "calciumPlusMagnesium";

export type CalciumMagnesiumInput = {
  calcium?: number;
  magnesium?: number;
  calciumPlusMagnesium?: number;
};

export type CalciumMagnesium = {
  calcium: number;
  magnesium: number;
  calciumPlusMagnesium: number;
};

export type CalciumMagnesiumResolution =
  | { ok: true; value: CalciumMagnesium; steps: CalculationStep[] }
  | { ok: false; reason: "insufficientData"; missing: CalciumMagnesiumField[] }
  | {
      ok: false;
      reason: "inconsistent";
      informedSum: number;
      computedSum: number;
      difference: number;
      tolerance: number;
    };

const CALCIUM_MAGNESIUM_SOURCES = ["teixeira-2017"];
const CALCIUM_SYMBOL = "Ca²⁺";
const MAGNESIUM_SYMBOL = "Mg²⁺";
const SUM_SYMBOL = "Ca²⁺ + Mg²⁺";
/** Absorbs floating point noise when comparing a difference against the tolerance. */
const TOLERANCE_EPSILON = 1e-9;

function cmolc(symbol: string, value: number): Operand {
  return { symbol, value, unit: "cmolc/dm3" };
}

function inconsistent(
  informedSum: number,
  computedSum: number,
  tolerance: number,
): CalciumMagnesiumResolution {
  return {
    ok: false,
    reason: "inconsistent",
    informedSum,
    computedSum,
    difference: Math.abs(computedSum - informedSum),
    tolerance,
  };
}

function sumFromParts(calcium: number, magnesium: number): CalciumMagnesiumResolution {
  const sum = calcium + magnesium;
  return {
    ok: true,
    value: { calcium, magnesium, calciumPlusMagnesium: sum },
    steps: [
      formulaStep({
        key: "conversions.calciumMagnesiumSum",
        expression: `{${CALCIUM_SYMBOL}} + {${MAGNESIUM_SYMBOL}}`,
        inputs: [cmolc(CALCIUM_SYMBOL, calcium), cmolc(MAGNESIUM_SYMBOL, magnesium)],
        result: cmolc(SUM_SYMBOL, sum),
        sourceIds: CALCIUM_MAGNESIUM_SOURCES,
      }),
    ],
  };
}

/**
 * Derives the missing cation from the informed sum. A negative result means the
 * known cation alone already exceeds the sum, so the smallest possible computed
 * sum (known cation + 0) is reported as inconsistent.
 */
function partFromSum(
  known: "calcium" | "magnesium",
  knownValue: number,
  sum: number,
  tolerance: number,
): CalciumMagnesiumResolution {
  const derived = sum - knownValue;
  if (derived < 0) {
    return inconsistent(sum, knownValue, tolerance);
  }

  const knownIsCalcium = known === "calcium";
  const knownSymbol = knownIsCalcium ? CALCIUM_SYMBOL : MAGNESIUM_SYMBOL;
  const derivedSymbol = knownIsCalcium ? MAGNESIUM_SYMBOL : CALCIUM_SYMBOL;

  return {
    ok: true,
    value: {
      calcium: knownIsCalcium ? knownValue : derived,
      magnesium: knownIsCalcium ? derived : knownValue,
      calciumPlusMagnesium: sum,
    },
    steps: [
      formulaStep({
        key: knownIsCalcium ? "conversions.magnesiumFromSum" : "conversions.calciumFromSum",
        expression: `({${SUM_SYMBOL}}) − {${knownSymbol}}`,
        inputs: [cmolc(SUM_SYMBOL, sum), cmolc(knownSymbol, knownValue)],
        result: cmolc(derivedSymbol, derived),
        sourceIds: CALCIUM_MAGNESIUM_SOURCES,
      }),
    ],
  };
}

function checkConsistency(
  informed: CalciumMagnesium,
  tolerance: number,
): CalciumMagnesiumResolution {
  const computedSum = informed.calcium + informed.magnesium;
  const difference = Math.abs(computedSum - informed.calciumPlusMagnesium);
  if (difference > tolerance + TOLERANCE_EPSILON) {
    return inconsistent(informed.calciumPlusMagnesium, computedSum, tolerance);
  }

  return {
    ok: true,
    value: informed,
    steps: [noteStep("conversions.calciumMagnesiumConsistent", { difference, tolerance })],
  };
}

const CALCIUM_MAGNESIUM_FIELDS: CalciumMagnesiumField[] = [
  "calcium",
  "magnesium",
  "calciumPlusMagnesium",
];

export function resolveCalciumMagnesium(
  input: CalciumMagnesiumInput,
  toleranceCmolc: number,
): CalciumMagnesiumResolution {
  const { calcium, magnesium, calciumPlusMagnesium } = input;

  if (calcium !== undefined && magnesium !== undefined && calciumPlusMagnesium !== undefined) {
    return checkConsistency({ calcium, magnesium, calciumPlusMagnesium }, toleranceCmolc);
  }
  if (calcium !== undefined && magnesium !== undefined) {
    return sumFromParts(calcium, magnesium);
  }
  if (calcium !== undefined && calciumPlusMagnesium !== undefined) {
    return partFromSum("calcium", calcium, calciumPlusMagnesium, toleranceCmolc);
  }
  if (magnesium !== undefined && calciumPlusMagnesium !== undefined) {
    return partFromSum("magnesium", magnesium, calciumPlusMagnesium, toleranceCmolc);
  }

  return {
    ok: false,
    reason: "insufficientData",
    missing: CALCIUM_MAGNESIUM_FIELDS.filter((field) => input[field] === undefined),
  };
}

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
