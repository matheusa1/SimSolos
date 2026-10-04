import {
  K_TO_K2O,
  P_KG_HA_PER_MG_DM3_PER_CM,
  P_TO_P2O5,
  POTASSIUM_MOLAR_MASS,
} from "./constants";
import { formulaStep, noteStep, traced } from "./trace";
import type { CalculationStep, Operand, Traced, Unit } from "./types";

export type NutrientSourceParameters = { concentrationPercent: number; efficiencyPercent: number };

export type NutrientRaiseInput = {
  current: number;
  target: number;
  depthCm: number;
  source: NutrientSourceParameters;
};

export type NutrientRaiseResult = {
  needed: boolean;
  /** Element (P or K), kg/ha */
  elementKgHa: number;
  /** Oxide equivalent (P₂O₅ or K₂O), kg/ha */
  oxideKgHa: number;
  /** Product dose, kg/ha */
  doseKgHa: number;
  /** Estimated soil level after the dose, same unit as the current level */
  estimatedAfter: number;
};

const SOURCE_IDS = ["pauletti-motta-2019", "sobral-2015"];

const DOSE_SYMBOL = "dose";
const CONCENTRATION_SYMBOL = "conc";
const EFFICIENCY_SYMBOL = "efic";
const DEPTH_SYMBOL = "p";
const CONCENTRATION_FRACTION = `({${CONCENTRATION_SYMBOL}} / 100)`;
const EFFICIENCY_FRACTION = `({${EFFICIENCY_SYMBOL}} / 100)`;

/** Describes how a nutrient is named, measured and converted in the audit trail. */
type NutrientSpec = {
  keyPrefix: string;
  soilUnit: Unit;
  symbols: {
    level: string;
    target: string;
    deficit: string;
    element: string;
    oxide: string;
    elementFactor: string;
    oxideFactor: string;
    after: string;
  };
  /** kg/ha of element per soil unit per cm of layer. */
  elementFactor: number;
  /** Mass factor converting element to oxide. */
  oxideFactor: number;
};

const PHOSPHORUS: NutrientSpec = {
  keyPrefix: "phosphorus",
  soilUnit: "mg/dm3",
  symbols: {
    level: "P",
    target: "P_meta",
    deficit: "ΔP",
    element: "P",
    oxide: "P₂O₅",
    elementFactor: "c_P",
    oxideFactor: "f_P₂O₅",
    after: "P'",
  },
  elementFactor: P_KG_HA_PER_MG_DM3_PER_CM,
  oxideFactor: P_TO_P2O5,
};

/**
 * c_K: kg of K per hectare per cmolc/dm³ per cm of layer. 1 cmolc/dm³ = 0.01 mol of K⁺ per dm³
 * and a 1 cm layer over 1 ha holds 1e5 dm³, so 0.01 × 39.098 g × 1e5 = 39.098 kg.
 */
const POTASSIUM: NutrientSpec = {
  keyPrefix: "potassium",
  soilUnit: "cmolc/dm3",
  symbols: {
    level: "K",
    target: "K_meta",
    deficit: "ΔK",
    element: "K",
    oxide: "K₂O",
    elementFactor: "c_K",
    oxideFactor: "f_K₂O",
    after: "K'",
  },
  elementFactor: POTASSIUM_MOLAR_MASS,
  oxideFactor: K_TO_K2O,
};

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
