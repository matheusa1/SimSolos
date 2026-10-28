import { formulaStep, noteStep } from "@/agronomy/trace";
import type { Indicators } from "@/agronomy/indicators";
import type { CalculationStep } from "@/agronomy/types";
import type { AnalysisInput, CorrectionConfig } from "@/server/schemas/analysis";
import { defaultTargets } from "../defaults";
import type { AnalysisTargets, SoilSummary } from "./types";

export function resolveTargets(
  input: AnalysisInput,
  soil: SoilSummary,
  indicators: Indicators,
  config: CorrectionConfig,
): AnalysisTargets {
  const defaults = defaultTargets(soil.clayBand);
  const phosphorusTarget = config.phosphorus.targetMgDm3;
  const potassiumSaturationPercent = config.potassium.targetSaturationPercent;
  const saturationFraction = potassiumSaturationPercent / 100;
  const potassiumTarget = (saturationFraction * (indicators.potentialCec - soil.potassium)) / (1 - saturationFraction);
  return {
    baseSaturation: input.targetBaseSaturation,
    phosphorusMgDm3: phosphorusTarget ?? defaults.phosphorusMgDm3,
    potassiumCmolcDm3: potassiumTarget,
    phosphorusDefaultApplied: phosphorusTarget === undefined,
    potassiumSaturationPercent,
  };
}

/** Records in the trace that a P target came from the reference data for the clay band. */
export function defaultTargetNotes(
  targets: AnalysisTargets,
  clayBand: SoilSummary["clayBand"],
): Record<"phosphorus", CalculationStep[]> {
  const note = (applied: boolean, key: string, target: number) =>
    applied ? [noteStep(key, { clayBand, target })] : [];
  return {
    phosphorus: note(targets.phosphorusDefaultApplied, "targets.phosphorusDefault", targets.phosphorusMgDm3),
  };
}

/** Converts the desired final K saturation into the K concentration required by the dose model. */
export function potassiumTargetStep(soil: SoilSummary, indicators: Indicators, targets: AnalysisTargets): CalculationStep {
  const r = targets.potassiumSaturationPercent / 100;
  return formulaStep({
    key: "potassium.targetFromSaturation",
    expression: "{r} × ({T} − {K_atual}) / (1 − {r})",
    inputs: [
      { symbol: "r", value: r, unit: "none" },
      { symbol: "T", value: indicators.potentialCec, unit: "cmolc/dm3" },
      { symbol: "K_atual", value: soil.potassium, unit: "cmolc/dm3" },
    ],
    result: { symbol: "K_meta", value: targets.potassiumCmolcDm3, unit: "cmolc/dm3" },
  });
}
