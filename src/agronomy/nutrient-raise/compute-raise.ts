import { formulaStep, noteStep, traced } from "../trace";
import type { CalculationStep, Operand, Traced } from "../types";
import {
  CONCENTRATION_FRACTION,
  CONCENTRATION_SYMBOL,
  DEPTH_SYMBOL,
  DOSE_SYMBOL,
  EFFICIENCY_FRACTION,
  EFFICIENCY_SYMBOL,
  type NutrientSpec,
  PHOSPHORUS,
  POTASSIUM,
  SOURCE_IDS,
} from "./specs";
import type { NutrientRaiseInput, NutrientRaiseResult } from "./types";

const none = (symbol: string, value: number): Operand => ({ symbol, value, unit: "none" });
const kgHa = (symbol: string, value: number): Operand => ({ symbol, value, unit: "kg/ha" });
const percent = (symbol: string, value: number): Operand => ({ symbol, value, unit: "percent" });

function computeRaise(spec: NutrientSpec, input: NutrientRaiseInput): Traced<NutrientRaiseResult> {
  const { current, target, depthCm, source } = input;
  const { keyPrefix, soilUnit, symbols: s } = spec;
  const soil = (symbol: string, value: number): Operand => ({ symbol, value, unit: soilUnit });
  const depth: Operand = { symbol: DEPTH_SYMBOL, value: depthCm, unit: "cm" };
  const concentration = percent(CONCENTRATION_SYMBOL, source.concentrationPercent);
  const efficiency = percent(EFFICIENCY_SYMBOL, source.efficiencyPercent);
  const elementFactor = none(s.elementFactor, spec.elementFactor);
  const oxideFactor = none(s.oxideFactor, spec.oxideFactor);
  const steps: CalculationStep[] = [];

  const deficit = target - current;
  steps.push(
    formulaStep({
      key: `${keyPrefix}.deficit`,
      expression: `{${s.target}} − {${s.level}}`,
      inputs: [soil(s.target, target), soil(s.level, current)],
      result: soil(s.deficit, deficit),
      sourceIds: SOURCE_IDS,
    }),
  );

  if (deficit <= 0) {
    steps.push(noteStep(`${keyPrefix}.noNeed`, { current, target }));
    return traced(
      { needed: false, elementKgHa: 0, oxideKgHa: 0, doseKgHa: 0, estimatedAfter: current },
      steps,
    );
  }

  const element = deficit * spec.elementFactor * depthCm;
  steps.push(
    formulaStep({
      key: `${keyPrefix}.element`,
      expression: `{${s.deficit}} × {${s.elementFactor}} × {${DEPTH_SYMBOL}}`,
      inputs: [soil(s.deficit, deficit), elementFactor, depth],
      result: kgHa(s.element, element),
      sourceIds: SOURCE_IDS,
    }),
  );

  const oxide = element * spec.oxideFactor;
  steps.push(
    formulaStep({
      key: `${keyPrefix}.oxide`,
      expression: `{${s.element}} × {${s.oxideFactor}}`,
      inputs: [kgHa(s.element, element), oxideFactor],
      result: kgHa(s.oxide, oxide),
      sourceIds: SOURCE_IDS,
    }),
  );

  const concentrationFraction = source.concentrationPercent / 100;
  const efficiencyFraction = source.efficiencyPercent / 100;
  const dose = oxide / concentrationFraction / efficiencyFraction;
  steps.push(
    formulaStep({
      key: `${keyPrefix}.dose`,
      expression: `{${s.oxide}} / ${CONCENTRATION_FRACTION} / ${EFFICIENCY_FRACTION}`,
      inputs: [kgHa(s.oxide, oxide), concentration, efficiency],
      result: kgHa(DOSE_SYMBOL, dose),
      sourceIds: SOURCE_IDS,
    }),
  );

  const estimatedAfter =
    current +
    (dose * concentrationFraction * efficiencyFraction) /
      spec.oxideFactor /
      (spec.elementFactor * depthCm);
  steps.push(
    formulaStep({
      key: `${keyPrefix}.estimatedAfter`,
      expression:
        `{${s.level}} + {${DOSE_SYMBOL}} × ${CONCENTRATION_FRACTION} × ${EFFICIENCY_FRACTION}` +
        ` / {${s.oxideFactor}} / ({${s.elementFactor}} × {${DEPTH_SYMBOL}})`,
      inputs: [
        soil(s.level, current),
        kgHa(DOSE_SYMBOL, dose),
        concentration,
        efficiency,
        oxideFactor,
        elementFactor,
        depth,
      ],
      result: soil(s.after, estimatedAfter),
      sourceIds: SOURCE_IDS,
    }),
  );

  return traced(
    { needed: true, elementKgHa: element, oxideKgHa: oxide, doseKgHa: dose, estimatedAfter },
    steps,
  );
}

/** Estimates the product needed to raise soil P (mg/dm³) from the current to the target level. */
export function computePhosphorusRaise(input: NutrientRaiseInput): Traced<NutrientRaiseResult> {
  return computeRaise(PHOSPHORUS, input);
}

/** Estimates the product needed to raise soil K (cmolc/dm³) from the current to the target. */
export function computePotassiumRaise(input: NutrientRaiseInput): Traced<NutrientRaiseResult> {
  return computeRaise(POTASSIUM, input);
}
