import type { AnalysisFieldErrors, AnalysisResult } from "@/server/analysis/interpret-analysis";
import type { HistoryStatus, InterpretationResponse } from "@/server/analysis/record-interpretation";
import { NO_ANALYSIS_ERRORS } from "./analysis-errors-model";

/** `historyStatus` tells whether the shown result was saved in the history; null without a result. */
export type Outcome = { fieldErrors: AnalysisFieldErrors; result: AnalysisResult | null; historyStatus: HistoryStatus | null };

export const INITIAL_OUTCOME: Outcome = { fieldErrors: NO_ANALYSIS_ERRORS, result: null, historyStatus: null };

/** A failed submission clears the previous result so it is never shown next to inputs it does not match. */
export function outcomeOf(response: InterpretationResponse): Outcome {
  if (!response.ok) return { fieldErrors: response.fieldErrors, result: null, historyStatus: null };
  return { fieldErrors: NO_ANALYSIS_ERRORS, result: response.result, historyStatus: response.history };
}
