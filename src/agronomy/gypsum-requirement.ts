import type { GypsumParameters } from "@/reference-data";
import type { CecSubsoilData, ClayMethod, GypsumInput } from "./gypsum-types";
import { formulaStep, noteStep } from "./trace";
import type { CalculationStep, Operand } from "./types";

const KG_PER_TON = 1000;

const kgHa = (symbol: string, value: number): Operand => ({ symbol, value, unit: "kg/ha" });
const percent = (symbol: string, value: number): Operand => ({ symbol, value, unit: "percent" });
const cmolc = (symbol: string, value: number): Operand => ({ symbol, value, unit: "cmolc/dm3" });
const factor = (symbol: string, value: number): Operand => ({ symbol, value, unit: "none" });

export type GypsumRequirement = { requirementKgHa: number; steps: CalculationStep[] };

function clayRequirement(input: Extract<GypsumInput, { method: ClayMethod }>, params: GypsumParameters): GypsumRequirement {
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

/** Effective CEC of the 20–40 cm layer: K + Mg + Ca + Al. */
function effectiveCecStep(subsoil: CecSubsoilData, sourceIds: string[]) {
  const cec = subsoil.potassium + subsoil.magnesium + subsoil.calcium + subsoil.aluminum;
  const step = formulaStep({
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
  return { cec, step };
}

function calciumCecRequirement(subsoil: CecSubsoilData, params: GypsumParameters): GypsumRequirement {
  const sourceIds = [...params.methodSourceIds.calciumCec];
  const { targetFraction, factorTHaPerCmolc } = params.calciumSaturation;
  const { cec, step: cecStep } = effectiveCecStep(subsoil, sourceIds);

  const rawKgHa = (targetFraction * cec - subsoil.calcium) * factorTHaPerCmolc * KG_PER_TON;
  const requirementKgHa = Math.max(rawKgHa, 0);
  const requirementStep = formulaStep({
    key: "gypsum.requirement",
    expression: "({fs} × {CTCe} − {Ca}) × {k} × 1000",
    inputs: [factor("fs", targetFraction), cmolc("CTCe", cec), cmolc("Ca", subsoil.calcium), factor("k", factorTHaPerCmolc)],
    result: kgHa("NG", requirementKgHa),
    sourceIds,
  });
  const noNeed = rawKgHa <= 0 ? [noteStep("gypsum.noNeed")] : [];
  return { requirementKgHa, steps: [cecStep, requirementStep, ...noNeed] };
}

export function gypsumRequirement(input: GypsumInput, params: GypsumParameters): GypsumRequirement {
  if (input.method === "calciumCec") return calciumCecRequirement(input.subsoil, params);
  return clayRequirement(input, params);
}
