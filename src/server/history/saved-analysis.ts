import type { InterpretationOverrides } from "@/reference-data";
import type { analysis, analysisCorrection } from "@/server/db/schema";
import type { BoundColumns } from "./columns";
import type { SavedAnalysis, SavedAnalysisInput, SavedCorrectionConfig } from "./types";

type AnalysisRow = typeof analysis.$inferSelect;
type CorrectionRow = typeof analysisCorrection.$inferSelect;

const optional = (value: number | null): number | undefined => value ?? undefined;

function toInput(row: AnalysisRow): SavedAnalysisInput {
  return {
    clayPercent: row.clayPercent,
    sandPercent: optional(row.sandPercent),
    siltPercent: optional(row.siltPercent),
    phosphorus: row.phosphorusMgDm3,
    carbon: row.carbonGDm3,
    phCaCl2: row.phCaCl2,
    aluminum: row.aluminum,
    potentialAcidity: row.potentialAcidity,
    calcium: optional(row.calcium),
    magnesium: optional(row.magnesium),
    calciumPlusMagnesium: optional(row.calciumPlusMagnesium),
    potassium: row.potassium,
    potassiumUnit: row.potassiumUnit,
    targetBaseSaturation: row.targetBaseSaturation,
  };
}

function toConfig(row: CorrectionRow): SavedCorrectionConfig {
  return {
    lime: { productId: row.limeProductId, prnt: row.limePrnt, caoPercent: row.limeCaoPercent, mgoPercent: row.limeMgoPercent },
    phosphorus: {
      productId: row.phosphorusProductId,
      p2o5Percent: row.phosphorusP2o5Percent,
      efficiencyPercent: row.phosphorusEfficiencyPercent,
      targetMgDm3: optional(row.phosphorusTargetMgDm3),
    },
    potassium: {
      productId: row.potassiumProductId,
      k2oPercent: row.potassiumK2oPercent,
      efficiencyPercent: row.potassiumEfficiencyPercent,
      targetCmolcDm3: optional(row.potassiumTargetCmolcDm3),
    },
  };
}

/** Rebuilds the bounds per rule; rows must come ordered by position. */
function toOverrides(bounds: readonly BoundColumns[]): InterpretationOverrides {
  const overrides: InterpretationOverrides = {};
  for (const { ruleId, upperBound } of bounds) (overrides[ruleId] ??= []).push(upperBound);
  return overrides;
}

/** What `getAnalysis` reads: the analysis, its correction, its bounds and the linked property name. */
export type SavedRows = {
  row: AnalysisRow;
  correction: CorrectionRow;
  bounds: BoundColumns[];
  propertyName: string | null;
  location: SavedAnalysis["location"];
};

export function toSavedAnalysis({ row, correction, bounds, propertyName, location }: SavedRows): SavedAnalysis {
  return {
    id: row.id,
    name: row.name,
    sampleLabel: row.sampleLabel,
    propertyName,
    location,
    rulesVersion: row.rulesVersion,
    lastInterpretedAt: row.lastInterpretedAt,
    input: toInput(row),
    config: toConfig(correction),
    overrides: toOverrides(bounds),
  };
}
