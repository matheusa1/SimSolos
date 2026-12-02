import type { Outcome } from "../analysis-outcome-model";
import type { ResultOrigin } from "../results/results-view-model/customized-rules";
import type { AnalysisViewInitial, ReopenedInfo } from "./view-state";

export type ReopenedWarning = "recalculated" | "needsReview";

type ShownOutcome = {
  /** The screen still shows the outcome the analysis was reopened with. */
  isSavedOutcome: boolean;
  hasResult: boolean;
};

/** The warning about updated rules (CA15); it speaks only of the reopened outcome. */
export function reopenedWarning(
  { rulesOutdated }: Pick<ReopenedInfo, "rulesOutdated">,
  { isSavedOutcome, hasResult }: ShownOutcome,
): ReopenedWarning | null {
  if (!rulesOutdated || !isSavedOutcome) return null;
  return hasResult ? "recalculated" : "needsReview";
}

export type ReopenedNoticeModel = ReopenedInfo & { warning: ReopenedWarning | null };

/** The identification of the open analysis and its warning for the outcome now shown. */
export function reopenedNotice(start: AnalysisViewInitial, outcome: Outcome): ReopenedNoticeModel | null {
  if (!start.reopened) return null;
  const shown = { isSavedOutcome: outcome === start.outcome, hasResult: outcome.result !== null };
  return { ...start.reopened, warning: reopenedWarning(start.reopened, shown) };
}

/** Whether the shown result is the one the saved analysis was reopened with, from its saved bounds (CA14). */
export function resultOrigin(start: AnalysisViewInitial, outcome: Outcome): ResultOrigin {
  return start.reopened !== null && outcome === start.outcome ? "saved" : "current";
}
