import type { AnalysisFieldErrors, AnalysisResult } from "@/server/analysis/interpret-analysis";
import type { HistoryStatus, InterpretationResponse } from "@/server/analysis/record-interpretation";
import { firstErrorTarget, NO_ANALYSIS_ERRORS, type ErrorTarget } from "./analysis-errors-model";

/** `historyStatus` tells whether the shown result was saved in the history; null without a result. */
export type Outcome = { fieldErrors: AnalysisFieldErrors; result: AnalysisResult | null; historyStatus: HistoryStatus | null };

export const INITIAL_OUTCOME: Outcome = { fieldErrors: NO_ANALYSIS_ERRORS, result: null, historyStatus: null };

/** A failed submission clears the previous result so it is never shown next to inputs it does not match. */
export function outcomeOf(response: InterpretationResponse): Outcome {
  if (!response.ok) return { fieldErrors: response.fieldErrors, result: null, historyStatus: null };
  return { fieldErrors: NO_ANALYSIS_ERRORS, result: response.result, historyStatus: response.history };
}

/**
 * Which error summary takes the focus. The errors the screen opened with (a reopened analysis that
 * can no longer be interpreted) do not move it: the reader starts from the top of the page.
 */
export function errorFocusTarget(outcome: Outcome, openingOutcome: Outcome): ErrorTarget | null {
  return outcome === openingOutcome ? null : firstErrorTarget(outcome.fieldErrors);
}
