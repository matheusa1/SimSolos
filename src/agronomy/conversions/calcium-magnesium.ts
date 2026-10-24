import { formulaStep, noteStep } from "../trace";
import {
  CALCIUM_MAGNESIUM_FIELDS,
  CALCIUM_MAGNESIUM_SOURCES,
  CALCIUM_SYMBOL,
  cmolc,
  MAGNESIUM_SYMBOL,
  SUM_SYMBOL,
  TOLERANCE_EPSILON,
  type CalciumMagnesium,
  type CalciumMagnesiumInput,
  type CalciumMagnesiumResolution,
} from "./calcium-magnesium-types";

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
