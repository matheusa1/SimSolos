import { classifyAll, type Classification, type ClassificationRequest } from "@/agronomy/classification";
import { computeIndicators, type IndicatorInput, type Indicators } from "@/agronomy/indicators";
import { estimateLimingScenario } from "@/agronomy/liming";
import type { CalculationStep } from "@/agronomy/types";
import type { ClayBandKey, InterpretationRule } from "@/reference-data";
import { optionalRequest } from "./soil";
import type { CorrectionPlan, SoilSummary } from "./types";

type ScenarioSoil = IndicatorInput & { phosphorus: number };

export type Scenario = {
  soil: ScenarioSoil;
  indicators: Indicators;
  classifications: Classification[];
  steps: CalculationStep[];
};

function scenarioRequests(soil: ScenarioSoil, indicators: Indicators, clayBand: ClayBandKey): ClassificationRequest[] {
  return [
    ...optionalRequest("baseSaturation", indicators.baseSaturation),
    ...optionalRequest("aluminumSaturation", indicators.aluminumSaturation),
    { attribute: "calcium", value: soil.calcium },
    { attribute: "magnesium", value: soil.magnesium },
    { attribute: "potassium", value: soil.potassium },
    { attribute: "phosphorus", value: soil.phosphorus, clayBand },
    { attribute: "aluminum", value: soil.aluminum },
    { attribute: "potentialAcidity", value: soil.potentialAcidity },
  ];
}

/** Soil after liming plus the P and K raises; traced as scenario, after indicators, after classes. */
export function estimateScenario(
  soil: SoilSummary,
  plan: CorrectionPlan,
  rules: readonly InterpretationRule[],
): Scenario {
  const limed = estimateLimingScenario(soil, plan.liming.result);
  const after: ScenarioSoil = {
    ...limed.value,
    potassium: plan.potassium.result.estimatedAfter,
    phosphorus: plan.phosphorus.result.estimatedAfter,
  };
  const indicators = computeIndicators(after);
  const classifications = classifyAll(scenarioRequests(after, indicators.value, soil.clayBand), rules);
  return {
    soil: after,
    indicators: indicators.value,
    classifications: classifications.value,
    steps: [...limed.steps, ...indicators.steps, ...classifications.steps],
  };
}
