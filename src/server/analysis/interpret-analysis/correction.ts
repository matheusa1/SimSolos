import type { Indicators } from "@/agronomy/indicators";
import { computeLiming, type LimeParameters, type LimingResult } from "@/agronomy/liming";
import { computePhosphorusRaise, computePotassiumRaise } from "@/agronomy/nutrient-raise";
import { noteStep, traced } from "@/agronomy/trace";
import type { CalculationStep, Traced } from "@/agronomy/types";
import { parameters } from "@/reference-data";
import type { CorrectionConfig } from "@/server/schemas/analysis";
import type { AnalysisTargets, CorrectionPlan, SoilSummary } from "./types";

const NOT_COMPUTABLE_LIMING: LimingResult = { needed: false, doseTHa: 0, calciumSupply: 0, magnesiumSupply: 0 };

/** V% is null when T = 0 (not preventable by the schema); liming is then skipped with a note. */
function planLiming(indicators: Indicators, target: number, product: LimeParameters): Traced<LimingResult> {
  if (indicators.baseSaturation === null) {
    return traced({ ...NOT_COMPUTABLE_LIMING }, [noteStep("liming.notComputable")]);
  }
  return computeLiming({
    baseSaturation: indicators.baseSaturation,
    targetBaseSaturation: target,
    potentialCec: indicators.potentialCec,
    depthCm: parameters.liming.referenceDepthCm,
    product,
  });
}

type CorrectionOutcome = {
  plan: CorrectionPlan;
  steps: Record<"liming" | "phosphorus" | "potassium", CalculationStep[]>;
};

export function planCorrection(
  soil: SoilSummary,
  indicators: Indicators,
  targets: AnalysisTargets,
  config: CorrectionConfig,
): CorrectionOutcome {
  const depthCm = parameters.liming.referenceDepthCm;
  const { lime, phosphorus: phosphorusSource, potassium: potassiumSource } = config;
  const limeParams: LimeParameters = { prnt: lime.prnt, caoPercent: lime.caoPercent, mgoPercent: lime.mgoPercent };
  const phosphorusParams = {
    p2o5Percent: phosphorusSource.p2o5Percent,
    efficiencyPercent: phosphorusSource.efficiencyPercent,
  };
  const potassiumParams = {
    k2oPercent: potassiumSource.k2oPercent,
    efficiencyPercent: potassiumSource.efficiencyPercent,
  };

  const liming = planLiming(indicators, targets.baseSaturation, limeParams);
  const phosphorus = computePhosphorusRaise({
    current: soil.phosphorus,
    target: targets.phosphorusMgDm3,
    depthCm,
    source: { concentrationPercent: phosphorusParams.p2o5Percent, efficiencyPercent: phosphorusParams.efficiencyPercent },
  });
  const potassium = computePotassiumRaise({
    current: soil.potassium,
    target: targets.potassiumCmolcDm3,
    depthCm,
    source: { concentrationPercent: potassiumParams.k2oPercent, efficiencyPercent: potassiumParams.efficiencyPercent },
  });

  return {
    plan: {
      liming: { productId: lime.productId, params: limeParams, result: liming.value },
      phosphorus: { productId: phosphorusSource.productId, params: phosphorusParams, result: phosphorus.value },
      potassium: { productId: potassiumSource.productId, params: potassiumParams, result: potassium.value },
    },
    steps: { liming: liming.steps, phosphorus: phosphorus.steps, potassium: potassium.steps },
  };
}
