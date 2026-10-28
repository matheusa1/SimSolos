import { classifyAll, findOutOfTarget } from "@/agronomy/classification";
import { convertPotassiumToCmolc, type CalciumMagnesium } from "@/agronomy/conversions";
import { computeIndicators } from "@/agronomy/indicators";
import type { CalculationStep } from "@/agronomy/types";
import { interpretationRules } from "@/reference-data";
import {
  analysisInputSchema,
  correctionConfigSchema,
  type AnalysisInput,
  type CorrectionConfig,
} from "@/server/schemas/analysis";
import { parseInput } from "@/server/schemas/parse";
import { resolveCations } from "./cations";
import { buildComparison } from "./comparison";
import { planCorrection } from "./correction";
import { estimateScenario } from "./scenario";
import { clayCalculationStep, classificationRequests, soilSummary } from "./soil";
import { defaultTargetNotes, potassiumTargetStep, resolveTargets } from "./targets";
import type { AnalysisResponse, AnalysisResult, TraceGroupKey } from "./types";

function traceGroups(groups: Array<[TraceGroupKey, CalculationStep[]]>): AnalysisResult["trace"] {
  return groups.filter(([, steps]) => steps.length > 0).map(([key, steps]) => ({ key, steps }));
}

function interpret(
  input: AnalysisInput,
  config: CorrectionConfig,
  cations: CalciumMagnesium,
  calciumMagnesiumSteps: CalculationStep[],
): AnalysisResult {
  const potassium = convertPotassiumToCmolc(input.potassium, input.potassiumUnit);
  const soil = soilSummary(input, cations, potassium.value);
  const indicators = computeIndicators(soil);
  const classifications = classifyAll(classificationRequests(soil, indicators.value), interpretationRules);
  const outOfTarget = findOutOfTarget(classifications.value, {
    value: indicators.value.baseSaturation,
    target: input.targetBaseSaturation,
  });
  const targets = resolveTargets(input, soil, indicators.value, config);
  const correction = planCorrection(soil, indicators.value, targets, config);
  const scenario = estimateScenario(soil, correction.plan);

  return {
    soil,
    indicators: indicators.value,
    classifications: classifications.value,
    outOfTarget: outOfTarget.value,
    targets,
    correction: correction.plan,
    scenarioIndicators: scenario.indicators,
    comparison: buildComparison(soil, indicators.value, classifications.value, scenario),
    trace: traceGroups([
      ["conversions", [...potassium.steps, ...calciumMagnesiumSteps, clayCalculationStep(input)]],
      ["indicators", indicators.steps],
      ["classification", classifications.steps],
      ["outOfTarget", outOfTarget.steps],
      ["liming", correction.steps.liming],
      ["phosphorus", [...defaultTargetNotes(targets, soil.clayBand).phosphorus, ...correction.steps.phosphorus]],
      ["potassium", [potassiumTargetStep(soil, indicators.value, targets), ...correction.steps.potassium]],
      ["limingScenario", scenario.steps],
    ]),
  };
}

/**
 * Validates the analysis form and correction settings (both, so every error is reported at once)
 * and coordinates the agronomy pipeline. Contains no agronomic formula.
 */
export function interpretAnalysis(rawInput: unknown, rawConfig: unknown): AnalysisResponse {
  const input = parseInput(analysisInputSchema, rawInput);
  const config = parseInput(correctionConfigSchema, rawConfig);
  const cations = input.ok ? resolveCations(input.data) : null;

  if (!input.ok || !config.ok || !cations?.ok) {
    const inputErrors = !input.ok ? input.fieldErrors : cations && !cations.ok ? cations.errors : {};
    const configErrors = config.ok ? {} : config.fieldErrors;
    return { ok: false, fieldErrors: { input: inputErrors, config: configErrors } };
  }

  return { ok: true, result: interpret(input.data, config.data, cations.value, cations.steps) };
}
