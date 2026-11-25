import type { GypsumParameters } from "@/reference-data";
import type { CalciumSaturation, SubsoilData } from "./gypsum-types";
import { formulaStep, noteStep } from "./trace";
import type { CalculationStep, Operand } from "./types";

/** Same sources of the aluminum saturation indicator of the surface layer. */
const ALUMINUM_SATURATION_SOURCES = ["teixeira-2017", "pauletti-motta-2019"];
/** Decimals used only to compare with the threshold, so floating point noise cannot flip the verdict. */
const COMPARISON_DECIMALS = 10;

const cmolc = (symbol: string, value: number): Operand => ({ symbol, value, unit: "cmolc/dm3" });
const percent = (symbol: string, value: number): Operand => ({ symbol, value, unit: "percent" });

/** Effective CEC (CTCe) of the 20–40 cm layer; null without the four cations or when it is zero. */
function subsoilCecOf(subsoil: SubsoilData): number | null {
  const { calcium, magnesium, potassium, aluminum } = subsoil;
  if (calcium === undefined || magnesium === undefined || potassium === undefined || aluminum === undefined) return null;
  const cec = potassium + magnesium + calcium + aluminum;
  return cec > 0 ? cec : null;
}

function saturationStep(key: string, cation: Operand, cec: number, resultSymbol: string, sourceIds: string[]) {
  const value = (cation.value / cec) * 100;
  const step = formulaStep({
    key,
    expression: `{${cation.symbol}} / {CTCe} × 100`,
    inputs: [cation, cmolc("CTCe", cec)],
    result: percent(resultSymbol, value),
    sourceIds,
  });
  return { value, step };
}

/** Fills m from the four cations when it was not informed; an informed m always prevails. */
export function withAluminumSaturation(subsoil: SubsoilData | undefined): {
  subsoil: SubsoilData | undefined;
  steps: CalculationStep[];
} {
  const cec = subsoil ? subsoilCecOf(subsoil) : null;
  if (!subsoil || cec === null || subsoil.aluminumSaturation !== undefined) return { subsoil, steps: [] };
  const aluminum = cmolc("Al", subsoil.aluminum as number);
  const { value, step } = saturationStep("gypsum.aluminumSaturation", aluminum, cec, "m", ALUMINUM_SATURATION_SOURCES);
  return { subsoil: { ...subsoil, aluminumSaturation: value }, steps: [step] };
}

/** Indication of the calcium saturation method. Informative: it never changes nor blocks the dose. */
export function calciumSaturationIndication(
  subsoil: SubsoilData,
  params: GypsumParameters,
): { indication: CalciumSaturation | null; steps: CalculationStep[] } {
  const cec = subsoilCecOf(subsoil);
  if (cec === null) return { indication: null, steps: [noteStep("gypsum.methodLimits")] };
  const sourceIds = [...params.methodSourceIds.calciumCec];
  const calcium = cmolc("Ca", subsoil.calcium as number);
  const { value, step } = saturationStep("gypsum.calciumSaturation", calcium, cec, "V_Ca", sourceIds);
  const thresholdPercent = params.calciumSaturationIndicationPercent;
  const below = Number(value.toFixed(COMPARISON_DECIMALS)) < thresholdPercent;
  const verdict = noteStep(below ? "gypsum.calciumSaturationBelow" : "gypsum.calciumSaturationAtOrAbove", {
    threshold: thresholdPercent,
  });
  return { indication: { percent: value, thresholdPercent, below }, steps: [step, verdict, noteStep("gypsum.methodLimits")] };
}
