import { formulaStep, noteStep, traced } from "./trace";
import type { CalculationStep, Operand, Traced } from "./types";

export type IndicatorInput = {
  calcium: number;
  magnesium: number;
  potassium: number;
  aluminum: number;
  potentialAcidity: number;
};

export type Indicators = {
  /** SB, cmolc/dm³ */
  baseSum: number;
  /** t (effective CEC), cmolc/dm³ */
  effectiveCec: number;
  /** T (CEC at pH 7.0), cmolc/dm³ */
  potentialCec: number;
  /** V%, null when T = 0 */
  baseSaturation: number | null;
  /** m%, null when t = 0 */
  aluminumSaturation: number | null;
};

const SOURCE_IDS = ["teixeira-2017", "pauletti-motta-2019"];

const charge = (symbol: string, value: number): Operand => ({ symbol, value, unit: "cmolc/dm3" });
const percent = (symbol: string, value: number): Operand => ({ symbol, value, unit: "percent" });

export function computeIndicators(input: IndicatorInput): Traced<Indicators> {
  const { calcium, magnesium, potassium, aluminum, potentialAcidity } = input;
  const steps: CalculationStep[] = [];

  const baseSum = calcium + magnesium + potassium;
  steps.push(
    formulaStep({
      key: "indicators.baseSum",
      expression: "{Ca²⁺} + {Mg²⁺} + {K⁺}",
      inputs: [charge("Ca²⁺", calcium), charge("Mg²⁺", magnesium), charge("K⁺", potassium)],
      result: charge("SB", baseSum),
      sourceIds: SOURCE_IDS,
    }),
  );

  const effectiveCec = baseSum + aluminum;
  steps.push(
    formulaStep({
      key: "indicators.effectiveCec",
      expression: "{SB} + {Al³⁺}",
      inputs: [charge("SB", baseSum), charge("Al³⁺", aluminum)],
      result: charge("t", effectiveCec),
      sourceIds: SOURCE_IDS,
    }),
  );

  const potentialCec = baseSum + potentialAcidity;
  steps.push(
    formulaStep({
      key: "indicators.potentialCec",
      expression: "{SB} + ({H + Al})",
      inputs: [charge("SB", baseSum), charge("H + Al", potentialAcidity)],
      result: charge("T", potentialCec),
      sourceIds: SOURCE_IDS,
    }),
  );

  const baseSaturation = saturation({
    key: "indicators.baseSaturation",
    expression: "100 × {SB} / {T}",
    part: charge("SB", baseSum),
    whole: charge("T", potentialCec),
    resultSymbol: "V",
  });

  const aluminumSaturation = saturation({
    key: "indicators.aluminumSaturation",
    expression: "100 × {Al³⁺} / {t}",
    part: charge("Al³⁺", aluminum),
    whole: charge("t", effectiveCec),
    resultSymbol: "m",
  });

  return traced(
    {
      baseSum,
      effectiveCec,
      potentialCec,
      baseSaturation: baseSaturation.value,
      aluminumSaturation: aluminumSaturation.value,
    },
    [...steps, ...baseSaturation.steps, ...aluminumSaturation.steps],
  );
}

type SaturationParams = {
  key: string;
  expression: string;
  part: Operand;
  whole: Operand;
  resultSymbol: string;
};

/** 100 × part / whole; null with a "<key>NotComputable" note when whole = 0. */
function saturation({
  key,
  expression,
  part,
  whole,
  resultSymbol,
}: SaturationParams): Traced<number | null> {
  if (whole.value === 0) {
    return traced(null, [noteStep(`${key}NotComputable`)]);
  }

  const value = (100 * part.value) / whole.value;
  return traced(value, [
    formulaStep({
      key,
      expression,
      inputs: [part, whole],
      result: percent(resultSymbol, value),
      sourceIds: SOURCE_IDS,
    }),
  ]);
}
