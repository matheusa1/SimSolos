import { interpretationRules, sanitizeOverrides } from "@/reference-data";
import { RULES_VERSION } from "@/reference-data/rules-version";
import { interpretAnalysis, type AnalysisResponse } from "@/server/analysis/interpret-analysis";
import type { SavedAnalysis } from "./types";

export type RecalculatedAnalysis = {
  response: AnalysisResponse;
  /** Interpreted with another rules version, so the result may differ from the original (CA15). */
  rulesOutdated: boolean;
};

type SavedData = Pick<SavedAnalysis, "input" | "config" | "overrides" | "rulesVersion">;

/**
 * Interprets a saved analysis again with the bounds saved with it, dropping the ones the current
 * rules no longer accept. Pure: nothing is saved and the history keeps its order (CA14).
 */
export function recalculateSaved({ input, config, overrides, rulesVersion }: SavedData): RecalculatedAnalysis {
  const applicable = sanitizeOverrides(interpretationRules, overrides);
  return { response: interpretAnalysis(input, config, applicable), rulesOutdated: rulesVersion !== RULES_VERSION };
}
