import type { GypsumMethod, GypsumParameters } from "@/reference-data";
import { formulaStep, noteStep, traced } from "./trace";
import type { CalculationStep, NoteStep, Operand, Traced } from "./types";

export type GypsumProductParameters = { calciumPercent: number; sulfurPercent: number };
/** Subsoil (20–40 cm) data: cations in cmolc/dm³, aluminum saturation in %. */
export type SubsoilData = {
  calcium?: number;
  magnesium?: number;
  potassium?: number;
  aluminum?: number;
  aluminumSaturation?: number;
};
/** The cations that make up the effective CEC (CTCe). */
export type CecSubsoilData = SubsoilData & Required<Pick<SubsoilData, "calcium" | "magnesium" | "potassium" | "aluminum">>;
export type GypsumTrigger = "lowCalcium" | "highAluminum" | "highAluminumSaturation";
type ClayMethod = Extract<GypsumMethod, "clay50" | "clay60">;
export type GypsumInput = { product: GypsumProductParameters } & (
  | { method: ClayMethod; clayPercent: number; subsoil?: SubsoilData }
  | { method: "calciumCec"; subsoil: CecSubsoilData }
);
export type GypsumCriteria = { evaluated: boolean; indicated: boolean | null; triggers: GypsumTrigger[] };
export type GypsumResult = {
  /** NG for the reference gypsum, kg/ha */
  requirementKgHa: number;
  /** NG adjusted to the product purity, kg/ha */
  doseKgHa: number;
  calciumKgHa: number;
  sulfurKgHa: number;
  /** Informative only: the dose is always calculated and the user decides. */
  criteria: GypsumCriteria;
};

type Criterion = {
  trigger: GypsumTrigger;
  value: number | undefined;
  threshold: number;
  isMet: (value: number, threshold: number) => boolean;
};

const kgHa = (symbol: string, value: number): Operand => ({ symbol, value, unit: "kg/ha" });
const percent = (symbol: string, value: number): Operand => ({ symbol, value, unit: "percent" });

const below = (value: number, threshold: number): boolean => value < threshold;
const above = (value: number, threshold: number): boolean => value > threshold;

function subsoilCriteria(subsoil: SubsoilData, params: GypsumParameters): Criterion[] {
  const thresholds = params.subsoilCriteria;
  return [
    { trigger: "lowCalcium", value: subsoil.calcium, threshold: thresholds.calciumBelowCmolcDm3, isMet: below },
    { trigger: "highAluminum", value: subsoil.aluminum, threshold: thresholds.aluminumAboveCmolcDm3, isMet: above },
    {
      trigger: "highAluminumSaturation",
      value: subsoil.aluminumSaturation,
      threshold: thresholds.aluminumSaturationAbovePercent,
      isMet: above,
    },
  ];
}

function evaluateCriteria(
  subsoil: SubsoilData | undefined,
  params: GypsumParameters,
): { criteria: GypsumCriteria; steps: NoteStep[] } {
  const provided = subsoil
    ? subsoilCriteria(subsoil, params).filter(
        (criterion): criterion is Criterion & { value: number } => criterion.value !== undefined,
      )
    : [];

  if (provided.length === 0) {
    return {
      criteria: { evaluated: false, indicated: null, triggers: [] },
      steps: [noteStep("gypsum.criteriaNotEvaluated")],
    };
  }

  const steps: NoteStep[] = [];
  const triggers: GypsumTrigger[] = [];
  for (const { trigger, value, threshold, isMet } of provided) {
    const met = isMet(value, threshold);
    if (met) triggers.push(trigger);
    steps.push(noteStep("gypsum.criterion", { criterion: trigger, value, threshold, met: String(met) }));
  }

  const indicated = triggers.length > 0;
  steps.push(noteStep(indicated ? "gypsum.indicated" : "gypsum.notIndicated"));
  return { criteria: { evaluated: true, indicated, triggers }, steps };
}

const cmolc = (symbol: string, value: number): Operand => ({ symbol, value, unit: "cmolc/dm3" });
const factor = (symbol: string, value: number): Operand => ({ symbol, value, unit: "none" });

const KG_PER_TON = 1000;

type Requirement = { requirementKgHa: number; steps: CalculationStep[] };

function clayRequirement(input: Extract<GypsumInput, { method: ClayMethod }>, params: GypsumParameters): Requirement {
  const k = params.clayFactorsKgHaPerPercent[input.method];
  const requirementKgHa = k * input.clayPercent;
  const step = formulaStep({
    key: "gypsum.requirement",
    expression: "{k} × {argila}",
    inputs: [factor("k", k), percent("argila", input.clayPercent)],
    result: kgHa("NG", requirementKgHa),
    sourceIds: [...params.methodSourceIds[input.method]],
  });
  return { requirementKgHa, steps: [step] };
}

function calciumCecRequirement(subsoil: CecSubsoilData, params: GypsumParameters): Requirement {
  const sourceIds = [...params.methodSourceIds.calciumCec];
  const { targetFraction, factorTHaPerCmolc } = params.calciumSaturation;
  const cec = subsoil.potassium + subsoil.magnesium + subsoil.calcium + subsoil.aluminum;
  const cecStep = formulaStep({
    key: "gypsum.cec",
    expression: "{K} + {Mg} + {Ca} + {Al}",
    inputs: [
      cmolc("K", subsoil.potassium),
      cmolc("Mg", subsoil.magnesium),
      cmolc("Ca", subsoil.calcium),
      cmolc("Al", subsoil.aluminum),
    ],
    result: cmolc("CTCe", cec),
    sourceIds,
  });

  const rawKgHa = (targetFraction * cec - subsoil.calcium) * factorTHaPerCmolc * KG_PER_TON;
  const requirementKgHa = Math.max(rawKgHa, 0);
  const requirementStep = formulaStep({
    key: "gypsum.requirement",
    expression: "({fs} × {CTCe} − {Ca}) × {k} × 1000",
    inputs: [factor("fs", targetFraction), cmolc("CTCe", cec), cmolc("Ca", subsoil.calcium), factor("k", factorTHaPerCmolc)],
    result: kgHa("NG", requirementKgHa),
    sourceIds,
  });
  const steps: CalculationStep[] = [cecStep, requirementStep];
  if (rawKgHa <= 0) steps.push(noteStep("gypsum.noNeed"));
  return { requirementKgHa, steps };
}

function requirementOf(input: GypsumInput, params: GypsumParameters): Requirement {
  if (input.method === "calciumCec") return calciumCecRequirement(input.subsoil, params);
  return clayRequirement(input, params);
}

export function computeGypsum(input: GypsumInput, params: GypsumParameters): Traced<GypsumResult> {
  const { product } = input;
  const sourceIds = [...params.methodSourceIds[input.method]];
  const { requirementKgHa, steps: requirementSteps } = requirementOf(input, params);
  const steps: CalculationStep[] = [...requirementSteps];

  const doseKgHa = (requirementKgHa * params.referenceCalciumPercent) / product.calciumPercent;
  steps.push(
    formulaStep({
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
    }),
  );

  const calciumKgHa = (doseKgHa * product.calciumPercent) / 100;
  steps.push(
    formulaStep({
      key: "gypsum.calcium",
      expression: "{dose} × {Ca_produto} / 100",
      inputs: [kgHa("dose", doseKgHa), percent("Ca_produto", product.calciumPercent)],
      result: kgHa("Ca", calciumKgHa),
      sourceIds,
    }),
  );

  const sulfurKgHa = (doseKgHa * product.sulfurPercent) / 100;
  steps.push(
    formulaStep({
      key: "gypsum.sulfur",
      expression: "{dose} × {S_produto} / 100",
      inputs: [kgHa("dose", doseKgHa), percent("S_produto", product.sulfurPercent)],
      result: kgHa("S", sulfurKgHa),
      sourceIds,
    }),
  );

  const { criteria, steps: criteriaSteps } = evaluateCriteria(input.subsoil, params);
  steps.push(...criteriaSteps, noteStep("gypsum.notLimeSubstitute"));

  return traced({ requirementKgHa, doseKgHa, calciumKgHa, sulfurKgHa, criteria }, steps);
}
