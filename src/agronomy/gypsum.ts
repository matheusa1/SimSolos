import type { GypsumParameters } from "@/reference-data";
import { evaluateCriteria } from "./gypsum-criteria";
import { gypsumRequirement } from "./gypsum-requirement";
import { calciumSaturationIndication, withAluminumSaturation } from "./gypsum-saturation";
import type { GypsumInput, GypsumProductParameters, GypsumResult } from "./gypsum-types";
import { formulaStep, noteStep, traced } from "./trace";
import type { CalculationStep, FormulaStep, Operand, Traced } from "./types";

export type {
  CalciumSaturation,
  CecSubsoilData,
  GypsumCriteria,
  GypsumInput,
  GypsumProductParameters,
  GypsumResult,
  GypsumTrigger,
  SubsoilData,
} from "./gypsum-types";

const kgHa = (symbol: string, value: number): Operand => ({ symbol, value, unit: "kg/ha" });
const percent = (symbol: string, value: number): Operand => ({ symbol, value, unit: "percent" });

/** NG adjusted to the product purity: the reference calcium content over the product's. */
function doseStep(requirementKgHa: number, product: GypsumProductParameters, params: GypsumParameters, sourceIds: string[]) {
  const doseKgHa = (requirementKgHa * params.referenceCalciumPercent) / product.calciumPercent;
  const step = formulaStep({
    key: "gypsum.dose",
    expression: "{NG} × {Ca_ref} / {Ca_produto}",
    inputs: [
      kgHa("NG", requirementKgHa),
      percent("Ca_ref", params.referenceCalciumPercent),
      percent("Ca_produto", product.calciumPercent),
    ],
    result: kgHa("dose", doseKgHa),
    sourceIds,
    assumptionKey: "gypsumPurityAdjustment",
  });
  return { doseKgHa, step };
}

type Nutrient = { key: string; productSymbol: string; resultSymbol: string; contentPercent: number };

/** Amount of one nutrient supplied by the dose, from the product content. */
function supplyStep(doseKgHa: number, nutrient: Nutrient, sourceIds: string[]): { amountKgHa: number; step: FormulaStep } {
  const { key, productSymbol, resultSymbol, contentPercent } = nutrient;
  const amountKgHa = (doseKgHa * contentPercent) / 100;
  const step = formulaStep({
    key,
    expression: `{dose} × {${productSymbol}} / 100`,
    inputs: [kgHa("dose", doseKgHa), percent(productSymbol, contentPercent)],
    result: kgHa(resultSymbol, amountKgHa),
    sourceIds,
  });
  return { amountKgHa, step };
}

/** Calcium and sulfur supplied by the dose, each with its own step. */
function supplySteps(doseKgHa: number, product: GypsumProductParameters, sourceIds: string[]) {
  const calcium = supplyStep(
    doseKgHa,
    { key: "gypsum.calcium", productSymbol: "Ca_produto", resultSymbol: "Ca", contentPercent: product.calciumPercent },
    sourceIds,
  );
  const sulfur = supplyStep(
    doseKgHa,
    { key: "gypsum.sulfur", productSymbol: "S_produto", resultSymbol: "S", contentPercent: product.sulfurPercent },
    sourceIds,
  );
  return {
    calciumKgHa: calcium.amountKgHa,
    sulfurKgHa: sulfur.amountKgHa,
    steps: [calcium.step, sulfur.step],
  };
}

/** Subsoil verdicts: calcium saturation (CEC method only) and the indication criteria. */
function evaluateSubsoil(input: GypsumInput, params: GypsumParameters) {
  const saturation =
    input.method === "calciumCec" ? calciumSaturationIndication(input.subsoil, params) : { indication: null, steps: [] };
  const derived = withAluminumSaturation(input.subsoil);
  const { criteria, steps } = evaluateCriteria(derived.subsoil, params);
  return { criteria, calciumSaturation: saturation.indication, steps: [...saturation.steps, ...derived.steps, ...steps] };
}

export function computeGypsum(input: GypsumInput, params: GypsumParameters): Traced<GypsumResult> {
  const sourceIds = [...params.methodSourceIds[input.method]];
  const { requirementKgHa, steps: requirementSteps } = gypsumRequirement(input, params);
  const { doseKgHa, step: doseFormula } = doseStep(requirementKgHa, input.product, params, sourceIds);
  const { calciumKgHa, sulfurKgHa, steps: supply } = supplySteps(doseKgHa, input.product, sourceIds);
  const { criteria, calciumSaturation, steps: subsoilSteps } = evaluateSubsoil(input, params);
  const steps: CalculationStep[] = [...requirementSteps, doseFormula, ...supply, ...subsoilSteps];

  steps.push(noteStep("gypsum.notLimeSubstitute"));
  return traced({ requirementKgHa, doseKgHa, calciumKgHa, sulfurKgHa, calciumSaturation, criteria }, steps);
}
