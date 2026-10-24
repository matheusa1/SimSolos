import { noteStep } from "@/agronomy/trace";
import type { CalculationStep } from "@/agronomy/types";
import type { AnalysisInput, CorrectionConfig } from "@/server/schemas/analysis";
import { defaultTargets } from "../defaults";
import type { AnalysisTargets } from "./types";

export function resolveTargets(input: AnalysisInput, config: CorrectionConfig): AnalysisTargets {
  const defaults = defaultTargets(input.clayBand);
  const phosphorusTarget = config.phosphorus.targetMgDm3;
  const potassiumTarget = config.potassium.targetCmolcDm3;
  return {
    baseSaturation: input.targetBaseSaturation,
    phosphorusMgDm3: phosphorusTarget ?? defaults.phosphorusMgDm3,
    potassiumCmolcDm3: potassiumTarget ?? defaults.potassiumCmolcDm3,
    phosphorusDefaultApplied: phosphorusTarget === undefined,
    potassiumDefaultApplied: potassiumTarget === undefined,
  };
}

/** Records in the trace that a P/K target came from the reference data for the clay band. */
export function defaultTargetNotes(
  targets: AnalysisTargets,
  clayBand: AnalysisInput["clayBand"],
): Record<"phosphorus" | "potassium", CalculationStep[]> {
  const note = (applied: boolean, key: string, target: number) =>
    applied ? [noteStep(key, { clayBand, target })] : [];
  return {
    phosphorus: note(targets.phosphorusDefaultApplied, "targets.phosphorusDefault", targets.phosphorusMgDm3),
    potassium: note(targets.potassiumDefaultApplied, "targets.potassiumDefault", targets.potassiumCmolcDm3),
  };
}
