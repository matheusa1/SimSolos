import type { InterpretationOverrides } from "@/reference-data";
import type { AnalysisInput, CorrectionConfig } from "@/server/schemas/analysis";

/** What an interpretation saves: validated values only, never the typed text (CA10). */
export type HistoryEntry = {
  input: AnalysisInput;
  config: CorrectionConfig;
  overrides: InterpretationOverrides;
  sampleLabel: string | null;
  /** Property to link (CA16), not yet checked for ownership; null links none. Not part of the content hash. */
  propertyId: string | null;
  /** Sample plot position inside the linked property (CA09), checked on save (CA10); not part of the content hash (CA11). */
  location: { lng: number; lat: number } | null;
};

/** Saved lab report as form values; absent optional values are `undefined`. */
export type SavedAnalysisInput = Omit<AnalysisInput, "clayBand">;

/** Saved correction configuration (prices are not saved); an absent target is `undefined`. */
export type SavedCorrectionConfig = {
  lime: { productId: string; prnt: number; caoPercent: number; mgoPercent: number };
  phosphorus: { productId: string; p2o5Percent: number; efficiencyPercent: number; targetMgDm3?: number };
  potassium: { productId: string; k2oPercent: number; efficiencyPercent: number; targetCmolcDm3?: number };
};

/** A saved analysis; `input`, `config` and `overrides` can be given to `interpretAnalysis` again (CA14). */
export type SavedAnalysis = {
  id: string;
  name: string | null;
  sampleLabel: string | null;
  /** Current name of the linked property; null when none is linked or it was deleted (CA16). */
  propertyName: string | null;
  /**
   * Sample plot position as saved (CA13); null when none was saved. Kept even when the property
   * was deleted (`propertyName` null): the position is the analysis's own data.
   */
  location: { lng: number; lat: number } | null;
  /** Compare with `RULES_VERSION` to warn about updated rules (CA15). */
  rulesVersion: string;
  lastInterpretedAt: Date;
  input: SavedAnalysisInput;
  config: SavedCorrectionConfig;
  overrides: InterpretationOverrides;
};

/** Main lab report values shown in each history item (CA13). */
export type AnalysisSummary = Pick<SavedAnalysisInput, "clayPercent" | "phosphorus" | "potassium" | "potassiumUnit" | "phCaCl2" | "carbon">;

export type AnalysisListItem = {
  id: string;
  name: string | null;
  sampleLabel: string | null;
  /** Current name of the linked property; null when none is linked or it was deleted (CA16). */
  propertyName: string | null;
  lastInterpretedAt: Date;
  summary: AnalysisSummary;
};

/** One page of the history; `page` is already clamped to 1..totalPages (totalPages ≥ 1). */
export type AnalysisPage = { items: AnalysisListItem[]; page: number; totalPages: number };
