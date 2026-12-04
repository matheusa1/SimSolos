import type { AnalysisFieldErrors, AnalysisResult } from "@/server/analysis/interpret-analysis";
import type { HistoryStatus, InterpretationResponse } from "@/server/analysis/record-interpretation";
import type { OverridesWarning } from "@/components/interpretation-overrides/prepared-overrides";
import { ptBR } from "@/i18n/pt-BR";
import type { ResultOrigin } from "./results/results-view-model/customized-rules";
import { firstErrorTarget, NO_ANALYSIS_ERRORS, type ErrorTarget } from "./analysis-errors-model";

/**
 * `historyStatus` tells whether the shown result was saved in the history; null without a result.
 * `overridesWarning`: the result used the default rules (account ones not loaded) or this browser's
 * with an unverified session (CA23).
 */
export type Outcome = {
  fieldErrors: AnalysisFieldErrors;
  result: AnalysisResult | null;
  historyStatus: HistoryStatus | null;
  overridesWarning?: OverridesWarning;
};

export const INITIAL_OUTCOME: Outcome = { fieldErrors: NO_ANALYSIS_ERRORS, result: null, historyStatus: null };

/** A failed submission clears the previous result so it is never shown next to inputs it does not match. */
export function outcomeOf(response: InterpretationResponse, warning: OverridesWarning | null = null): Outcome {
  if (!response.ok) return { fieldErrors: response.fieldErrors, result: null, historyStatus: null };
  const outcome: Outcome = { fieldErrors: NO_ANALYSIS_ERRORS, result: response.result, historyStatus: response.history };
  return warning === null ? outcome : { ...outcome, overridesWarning: warning };
}

const WARNING_TEXTS: Record<OverridesWarning, string> = {
  accountUnavailable: ptBR.accountData.interpretationWithoutAccountOverrides,
  sessionUnknown: ptBR.accountData.interpretationWithUnverifiedSession,
};

/** The pt-BR warning shown with a result interpreted without certain customizations (CA23). */
export function overridesWarningText(outcome: Outcome): string | null {
  if (outcome.result === null || outcome.overridesWarning === undefined) return null;
  return WARNING_TEXTS[outcome.overridesWarning];
}

/**
 * Which error summary takes the focus. The errors the screen opened with (a reopened analysis that
 * can no longer be interpreted) do not move it: the reader starts from the top of the page.
 */
export function errorFocusTarget(outcome: Outcome, openingOutcome: Outcome): ErrorTarget | null {
  return outcome === openingOutcome ? null : firstErrorTarget(outcome.fieldErrors);
}

/**
 * What the results area shows: `historyStatus` tells whether the result was saved (CA02, CA12),
 * `overridesWarning` why it used the default rules (CA23) and `resultOrigin` whether its customized
 * bounds are the ones saved with a reopened analysis or the current ones (CA14).
 */
export function resultView(outcome: Outcome, resultOrigin: ResultOrigin) {
  return { result: outcome.result, historyStatus: outcome.historyStatus, overridesWarning: overridesWarningText(outcome), resultOrigin };
}
