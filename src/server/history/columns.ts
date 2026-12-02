import type { InterpretationOverrides } from "@/reference-data";
import type { AnalysisInput, CorrectionConfig } from "@/server/schemas/analysis";

/** Lab report columns of `analysis`; an absent optional value is null, never 0. */
export function reportColumns(input: AnalysisInput) {
  return {
    clayPercent: input.clayPercent,
    sandPercent: input.sandPercent ?? null,
    siltPercent: input.siltPercent ?? null,
    phosphorusMgDm3: input.phosphorus,
    carbonGDm3: input.carbon,
    phCaCl2: input.phCaCl2,
    aluminum: input.aluminum,
    potentialAcidity: input.potentialAcidity,
    calcium: input.calcium ?? null,
    magnesium: input.magnesium ?? null,
    calciumPlusMagnesium: input.calciumPlusMagnesium ?? null,
    potassium: input.potassium,
    potassiumUnit: input.potassiumUnit,
    targetBaseSaturation: input.targetBaseSaturation,
  };
}

/** Columns of `analysis_correction`; product prices are not saved. */
export function correctionColumns({ lime, phosphorus, potassium }: CorrectionConfig) {
  return {
    limeProductId: lime.productId,
    limePrnt: lime.prnt,
    limeCaoPercent: lime.caoPercent,
    limeMgoPercent: lime.mgoPercent,
    phosphorusProductId: phosphorus.productId,
    phosphorusP2o5Percent: phosphorus.p2o5Percent,
    phosphorusEfficiencyPercent: phosphorus.efficiencyPercent,
    phosphorusTargetMgDm3: phosphorus.targetMgDm3 ?? null,
    potassiumProductId: potassium.productId,
    potassiumK2oPercent: potassium.k2oPercent,
    potassiumEfficiencyPercent: potassium.efficiencyPercent,
    potassiumTargetCmolcDm3: potassium.targetCmolcDm3 ?? null,
  };
}

export type BoundColumns = { ruleId: string; position: number; upperBound: number };

/** One row per customized bound, ordered by rule id and position. */
export function boundColumns(overrides: InterpretationOverrides): BoundColumns[] {
  return Object.keys(overrides)
    .sort((a, b) => a.localeCompare(b))
    .flatMap((ruleId) => (overrides[ruleId] ?? []).map((upperBound, position) => ({ ruleId, position, upperBound })));
}
