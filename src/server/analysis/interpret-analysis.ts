import {
  classifyAll,
  findOutOfTarget,
  type Classification,
  type ClassificationRequest,
  type OutOfTargetItem,
} from "@/agronomy/classification";
import { convertPotassiumToCmolc, resolveCalciumMagnesium, type CalciumMagnesium } from "@/agronomy/conversions";
import { computeIndicators, type IndicatorInput, type Indicators } from "@/agronomy/indicators";
import { computeLiming, estimateLimingScenario, type LimeParameters, type LimingResult } from "@/agronomy/liming";
import { computePhosphorusRaise, computePotassiumRaise, type NutrientRaiseResult } from "@/agronomy/nutrient-raise";
import { noteStep, traced } from "@/agronomy/trace";
import type { CalculationStep, Traced, Unit } from "@/agronomy/types";
import { ptBR } from "@/i18n/pt-BR";
import {
  interpretationRules,
  parameters,
  type AttributeKey,
  type ClassStatus,
  type ClayBandKey,
} from "@/reference-data";
import {
  analysisInputSchema,
  correctionConfigSchema,
  type AnalysisInput,
  type CorrectionConfig,
} from "@/server/schemas/analysis";
import { fillTemplate } from "@/server/schemas/messages";
import { parseInput, type FieldErrors } from "@/server/schemas/parse";
import { defaultTargets } from "./defaults";

export type AnalysisFieldErrors = { input: FieldErrors; config: FieldErrors };

export type ClassRef = { classKey: string | null; status: ClassStatus | null };

export type ComparisonRow = {
  attribute: AttributeKey | "baseSum" | "effectiveCec" | "potentialCec";
  unit: Unit;
  before: number;
  /** null when the attribute has no classification (SB, t, T). */
  beforeClass: ClassRef | null;
  /** null when not estimated (pH). */
  after: number | null;
  afterClass: ClassRef | null;
  estimated: boolean;
};

export type TraceGroupKey =
  | "conversions"
  | "indicators"
  | "classification"
  | "outOfTarget"
  | "liming"
  | "phosphorus"
  | "potassium"
  | "limingScenario";

export type SoilSummary = {
  clayBand: ClayBandKey;
  clayPercent?: number;
  sandPercent?: number;
  siltPercent?: number;
  phosphorus: number;
  carbon: number;
  phCaCl2: number;
  aluminum: number;
  potentialAcidity: number;
  calcium: number;
  magnesium: number;
  calciumPlusMagnesium: number;
  /** cmolc/dm³ */
  potassium: number;
};

export type AnalysisTargets = {
  baseSaturation: number;
  phosphorusMgDm3: number;
  potassiumCmolcDm3: number;
  phosphorusDefaultApplied: boolean;
  potassiumDefaultApplied: boolean;
};

export type CorrectionPlan = {
  liming: { productId: string; params: LimeParameters; result: LimingResult };
  phosphorus: {
    productId: string;
    params: { p2o5Percent: number; efficiencyPercent: number };
    result: NutrientRaiseResult;
  };
  potassium: {
    productId: string;
    params: { k2oPercent: number; efficiencyPercent: number };
    result: NutrientRaiseResult;
  };
};

export type AnalysisResult = {
  soil: SoilSummary;
  indicators: Indicators;
  classifications: Classification[];
  outOfTarget: OutOfTargetItem[];
  targets: AnalysisTargets;
  correction: CorrectionPlan;
  scenarioIndicators: Indicators;
  comparison: ComparisonRow[];
  /** Groups with zero steps are omitted. */
  trace: Array<{ key: TraceGroupKey; steps: CalculationStep[] }>;
};

export type AnalysisResponse = { ok: true; result: AnalysisResult } | { ok: false; fieldErrors: AnalysisFieldErrors };

/** Rounds away floating point noise before showing a number inside a message. */
const forMessage = (value: number): number => Math.round(value * 100) / 100;

type CalciumMagnesiumOutcome =
  | { ok: true; value: CalciumMagnesium; steps: CalculationStep[] }
  | { ok: false; errors: FieldErrors };

function resolveCations(input: AnalysisInput): CalciumMagnesiumOutcome {
  const resolution = resolveCalciumMagnesium(input, parameters.calciumMagnesiumTolerance.cmolcDm3);
  if (resolution.ok) return resolution;
  if (resolution.reason === "inconsistent") {
    const message = fillTemplate(ptBR.validation.calciumMagnesiumInconsistent, {
      informed: forMessage(resolution.informedSum),
      computed: forMessage(resolution.computedSum),
      tolerance: forMessage(resolution.tolerance),
    });
    return { ok: false, errors: { calciumPlusMagnesium: [message] } };
  }
  // Unreachable after schema validation; mapped defensively.
  const errors: FieldErrors = {};
  for (const field of resolution.missing) errors[field] = [ptBR.validation.calciumMagnesiumTwoOfThree];
  return { ok: false, errors };
}

function optionalTexture(input: AnalysisInput): Pick<SoilSummary, "clayPercent" | "sandPercent" | "siltPercent"> {
  return {
    ...(input.clayPercent !== undefined && { clayPercent: input.clayPercent }),
    ...(input.sandPercent !== undefined && { sandPercent: input.sandPercent }),
    ...(input.siltPercent !== undefined && { siltPercent: input.siltPercent }),
  };
}

function soilSummary(input: AnalysisInput, cations: CalciumMagnesium, potassium: number): SoilSummary {
  return {
    clayBand: input.clayBand,
    ...optionalTexture(input),
    phosphorus: input.phosphorus,
    carbon: input.carbon,
    phCaCl2: input.phCaCl2,
    aluminum: input.aluminum,
    potentialAcidity: input.potentialAcidity,
    calcium: cations.calcium,
    magnesium: cations.magnesium,
    calciumPlusMagnesium: cations.calciumPlusMagnesium,
    potassium,
  };
}

const optionalRequest = (
  attribute: AttributeKey,
  value: number | null | undefined,
): ClassificationRequest[] => (value === null || value === undefined ? [] : [{ attribute, value }]);

function classificationRequests(soil: SoilSummary, indicators: Indicators): ClassificationRequest[] {
  return [
    { attribute: "phCaCl2", value: soil.phCaCl2, method: "cacl2" },
    { attribute: "phosphorus", value: soil.phosphorus, clayBand: soil.clayBand },
    { attribute: "potassium", value: soil.potassium },
    { attribute: "calcium", value: soil.calcium },
    { attribute: "magnesium", value: soil.magnesium },
    { attribute: "carbon", value: soil.carbon },
    { attribute: "aluminum", value: soil.aluminum },
    { attribute: "potentialAcidity", value: soil.potentialAcidity },
    ...optionalRequest("baseSaturation", indicators.baseSaturation),
    ...optionalRequest("aluminumSaturation", indicators.aluminumSaturation),
    ...optionalRequest("clay", soil.clayPercent),
    ...optionalRequest("sand", soil.sandPercent),
    ...optionalRequest("silt", soil.siltPercent),
  ];
}

function resolveTargets(input: AnalysisInput, config: CorrectionConfig): AnalysisTargets {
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
function defaultTargetNotes(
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

function planCorrection(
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

type ScenarioSoil = IndicatorInput & { phosphorus: number };

type Scenario = {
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
function estimateScenario(soil: SoilSummary, plan: CorrectionPlan): Scenario {
  const limed = estimateLimingScenario(soil, plan.liming.result);
  const after: ScenarioSoil = {
    ...limed.value,
    potassium: plan.potassium.result.estimatedAfter,
    phosphorus: plan.phosphorus.result.estimatedAfter,
  };
  const indicators = computeIndicators(after);
  const classifications = classifyAll(scenarioRequests(after, indicators.value, soil.clayBand), interpretationRules);
  return {
    soil: after,
    indicators: indicators.value,
    classifications: classifications.value,
    steps: [...limed.steps, ...indicators.steps, ...classifications.steps],
  };
}

type ComparedAttribute = ComparisonRow["attribute"];

type ComparisonEntry = { attribute: ComparedAttribute; unit: Unit; before: number | null; after: number | null };

function classRefOf(classifications: readonly Classification[], attribute: ComparedAttribute): ClassRef | null {
  const found = classifications.find((item) => item.attribute === attribute);
  return found ? { classKey: found.classKey, status: found.status } : null;
}

function comparisonEntries(soil: SoilSummary, indicators: Indicators, scenario: Scenario): ComparisonEntry[] {
  const after = scenario.indicators;
  const cmolc = "cmolc/dm3";
  return [
    { attribute: "baseSaturation", unit: "percent", before: indicators.baseSaturation, after: after.baseSaturation },
    {
      attribute: "aluminumSaturation",
      unit: "percent",
      before: indicators.aluminumSaturation,
      after: after.aluminumSaturation,
    },
    { attribute: "phCaCl2", unit: "pH", before: soil.phCaCl2, after: null },
    { attribute: "calcium", unit: cmolc, before: soil.calcium, after: scenario.soil.calcium },
    { attribute: "magnesium", unit: cmolc, before: soil.magnesium, after: scenario.soil.magnesium },
    { attribute: "potassium", unit: cmolc, before: soil.potassium, after: scenario.soil.potassium },
    { attribute: "phosphorus", unit: "mg/dm3", before: soil.phosphorus, after: scenario.soil.phosphorus },
    { attribute: "aluminum", unit: cmolc, before: soil.aluminum, after: scenario.soil.aluminum },
    { attribute: "potentialAcidity", unit: cmolc, before: soil.potentialAcidity, after: scenario.soil.potentialAcidity },
    { attribute: "baseSum", unit: cmolc, before: indicators.baseSum, after: after.baseSum },
    { attribute: "effectiveCec", unit: cmolc, before: indicators.effectiveCec, after: after.effectiveCec },
    { attribute: "potentialCec", unit: cmolc, before: indicators.potentialCec, after: after.potentialCec },
  ];
}

/** Rows whose "before" value is not computable (V or m with zero CEC) are omitted. */
function buildComparison(
  soil: SoilSummary,
  indicators: Indicators,
  classifications: readonly Classification[],
  scenario: Scenario,
): ComparisonRow[] {
  return comparisonEntries(soil, indicators, scenario).flatMap(({ attribute, unit, before, after }) => {
    if (before === null) return [];
    const estimated = after !== null;
    return [
      {
        attribute,
        unit,
        before,
        beforeClass: classRefOf(classifications, attribute),
        after,
        afterClass: estimated ? classRefOf(scenario.classifications, attribute) : null,
        estimated,
      },
    ];
  });
}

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
  const targets = resolveTargets(input, config);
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
      ["conversions", [...potassium.steps, ...calciumMagnesiumSteps]],
      ["indicators", indicators.steps],
      ["classification", classifications.steps],
      ["outOfTarget", outOfTarget.steps],
      ["liming", correction.steps.liming],
      ["phosphorus", [...defaultTargetNotes(targets, input.clayBand).phosphorus, ...correction.steps.phosphorus]],
      ["potassium", [...defaultTargetNotes(targets, input.clayBand).potassium, ...correction.steps.potassium]],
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
