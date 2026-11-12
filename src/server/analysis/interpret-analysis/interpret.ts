import { classifyAll, findOutOfTarget } from "@/agronomy/classification";
import { convertPotassiumToCmolc, type CalciumMagnesium } from "@/agronomy/conversions";
import { computeIndicators } from "@/agronomy/indicators";
import type { CalculationStep } from "@/agronomy/types";
import {
  applyOverrides,
  interpretationRules,
  type InterpretationOverrides,
  type InterpretationRule,
} from "@/reference-data";
import {
  analysisInputSchema,
  correctionConfigSchema,
  type AnalysisInput,
  type CorrectionConfig,
} from "@/server/schemas/analysis";
import { parseInterpretationOverrides } from "@/server/schemas/interpretation-overrides";
import { parseInput, type FieldErrors, type ParseResult } from "@/server/schemas/parse";
import { resolveCations } from "./cations";
import { buildComparison } from "./comparison";
import { planCorrection } from "./correction";
import { customizationNotes, customizedAttributes } from "./customization";
import { estimateScenario } from "./scenario";
import { classificationRequests, soilSummary } from "./soil";
import { defaultTargetNotes, resolveTargets } from "./targets";
import type { AnalysisResponse, AnalysisResult, TraceGroupKey } from "./types";

function traceGroups(groups: Array<[TraceGroupKey, CalculationStep[]]>): AnalysisResult["trace"] {
  return groups.filter(([, steps]) => steps.length > 0).map(([key, steps]) => ({ key, steps }));
}

type Interpretation = {
  input: AnalysisInput;
  config: CorrectionConfig;
  overrides: InterpretationOverrides;
  cations: CalciumMagnesium;
  calciumMagnesiumSteps: CalculationStep[];
};

function interpret({ input, config, overrides, cations, calciumMagnesiumSteps }: Interpretation): AnalysisResult {
  const rules: InterpretationRule[] = applyOverrides(interpretationRules, overrides);
  const potassium = convertPotassiumToCmolc(input.potassium, input.potassiumUnit);
  const soil = soilSummary(input, cations, potassium.value);
  const indicators = computeIndicators(soil);
  const classifications = classifyAll(classificationRequests(soil, indicators.value), rules);
  const customized = customizedAttributes(classifications.value, overrides);
  const outOfTarget = findOutOfTarget(classifications.value, {
    value: indicators.value.baseSaturation,
    target: input.targetBaseSaturation,
  });
  const targets = resolveTargets(input, config);
  const correction = planCorrection(soil, indicators.value, targets, config);
  const scenario = estimateScenario(soil, correction.plan, rules);

  return {
    soil,
    indicators: indicators.value,
    classifications: classifications.value,
    outOfTarget: outOfTarget.value,
    customizedAttributes: customized,
    targets,
    correction: correction.plan,
    scenarioIndicators: scenario.indicators,
    comparison: buildComparison(soil, indicators.value, classifications.value, scenario),
    trace: traceGroups([
      ["conversions", [...potassium.steps, ...calciumMagnesiumSteps]],
      ["indicators", indicators.steps],
      ["classification", [...customizationNotes(customized), ...classifications.steps]],
      ["outOfTarget", outOfTarget.steps],
      ["liming", correction.steps.liming],
      ["phosphorus", [...defaultTargetNotes(targets, input.clayBand).phosphorus, ...correction.steps.phosphorus]],
      ["potassium", [...defaultTargetNotes(targets, input.clayBand).potassium, ...correction.steps.potassium]],
      ["limingScenario", scenario.steps],
    ]),
  };
}

function reportErrors(
  input: ParseResult<AnalysisInput>,
  overrides: ParseResult<InterpretationOverrides>,
  cations: ReturnType<typeof resolveCations> | null,
): FieldErrors {
  const baseErrors = !input.ok ? input.fieldErrors : cations && !cations.ok ? cations.errors : {};
  return overrides.ok ? baseErrors : { ...baseErrors, ...overrides.fieldErrors };
}

/**
 * Validates the analysis form, correction settings and customized interpretation bounds (all, so every
 * error is reported at once) and coordinates the agronomy pipeline. Contains no agronomic formula.
 */
export function interpretAnalysis(rawInput: unknown, rawConfig: unknown, rawOverrides?: unknown): AnalysisResponse {
  const input = parseInput(analysisInputSchema, rawInput);
  const config = parseInput(correctionConfigSchema, rawConfig);
  const overrides = parseInterpretationOverrides(rawOverrides);
  const cations = input.ok ? resolveCations(input.data) : null;

  if (!input.ok || !config.ok || !overrides.ok || !cations?.ok) {
    const configErrors = config.ok ? {} : config.fieldErrors;
    return { ok: false, fieldErrors: { input: reportErrors(input, overrides, cations), config: configErrors } };
  }

  const { value, steps } = cations;
  const interpretation = { input: input.data, config: config.data, overrides: overrides.data };
  return { ok: true, result: interpret({ ...interpretation, cations: value, calciumMagnesiumSteps: steps }) };
}
