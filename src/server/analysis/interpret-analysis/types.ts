import type { Classification, OutOfTargetItem } from "@/agronomy/classification";
import type { Indicators } from "@/agronomy/indicators";
import type { LimeParameters, LimingResult } from "@/agronomy/liming";
import type { NutrientRaiseResult } from "@/agronomy/nutrient-raise";
import type { CalculationStep, Unit } from "@/agronomy/types";
import type { AttributeKey, ClassStatus, ClayBandKey } from "@/reference-data";
import type { FieldErrors } from "@/server/schemas/parse";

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
  /** Attributes classified with a customized interpretation rule; empty with the default table. */
  customizedAttributes: AttributeKey[];
  targets: AnalysisTargets;
  correction: CorrectionPlan;
  scenarioIndicators: Indicators;
  comparison: ComparisonRow[];
  /** Groups with zero steps are omitted. */
  trace: Array<{ key: TraceGroupKey; steps: CalculationStep[] }>;
};

export type AnalysisResponse = { ok: true; result: AnalysisResult } | { ok: false; fieldErrors: AnalysisFieldErrors };
