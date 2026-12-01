import { analysisHeading } from "@/components/history/model/item-view";
import type { AccountFailure, AccountResult } from "@/server/account/with-account";
import type { AnalysisResponse } from "@/server/analysis/interpret-analysis";
import { recalculateSaved } from "@/server/history/reopen";
import type { SavedAnalysis } from "@/server/history/types";
import { NO_ANALYSIS_ERRORS } from "../analysis-errors-model";
import type { Outcome } from "../analysis-outcome-model";
import { savedSource } from "../csv-import/model/sample-label";
import { savedConfigValues, savedFormValues } from "./saved-values";
import type { AnalysisViewInitial } from "./view-state";

/** States without any saved data: nothing about the requested analysis goes with them (CA18). */
export type ReopenFailureKind = "invite" | "notFound" | "unavailable";

export type AnalysisPageState =
  | { kind: "blank" }
  | { kind: ReopenFailureKind }
  | { kind: "reopened"; id: string; initial: AnalysisViewInitial };

const FAILURE_KINDS: Record<AccountFailure, ReopenFailureKind> = {
  unauthenticated: "invite",
  notFound: "notFound",
  invalid: "notFound",
  unavailable: "unavailable",
};

/** A recalculation is not a save, so it carries no history status (no "saved" notice). */
function reopenedOutcome(response: AnalysisResponse): Outcome {
  if (!response.ok) return { fieldErrors: response.fieldErrors, result: null, historyStatus: null };
  return { fieldErrors: NO_ANALYSIS_ERRORS, result: response.result, historyStatus: null };
}

function reopenedViewState(saved: SavedAnalysis): AnalysisViewInitial {
  const { response, rulesOutdated } = recalculateSaved(saved);
  return {
    values: savedFormValues(saved.input),
    config: savedConfigValues(saved.config),
    outcome: reopenedOutcome(response),
    source: savedSource(saved.sampleLabel),
    reopened: { ...analysisHeading(saved), interpretedAt: saved.lastInterpretedAt.toISOString(), rulesOutdated },
  };
}

/**
 * What the analysis page shows for the `analysis` search param. Without it nothing is loaded, so
 * the plain screen never reads the session or the database (CA23).
 */
export async function analysisPageState(
  rawId: unknown,
  load: (rawId: unknown) => Promise<AccountResult<SavedAnalysis>>,
): Promise<AnalysisPageState> {
  if (rawId === undefined) return { kind: "blank" };
  const loaded = await load(rawId);
  if (!loaded.ok) return { kind: FAILURE_KINDS[loaded.reason] };
  return { kind: "reopened", id: loaded.data.id, initial: reopenedViewState(loaded.data) };
}
