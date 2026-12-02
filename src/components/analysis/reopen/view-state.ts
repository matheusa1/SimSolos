import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import { initialAnalysisValues, type AnalysisFormValues } from "../analysis-form-model";
import { INITIAL_OUTCOME, type Outcome } from "../analysis-outcome-model";
import { initialConfigValues, type CorrectionConfigValues } from "../correction-config-model";
import { MANUAL_SOURCE, type FormSource } from "../csv-import/model/sample-label";

/** Identification of the open analysis; serializable, from the server to the screen. */
export type ReopenedInfo = {
  title: string;
  sampleText: string | null;
  /** ISO instant, formatted where the viewer's time zone is known. */
  interpretedAt: string;
  rulesOutdated: boolean;
};

/** What the analysis screen starts with. */
export type AnalysisViewInitial = {
  values: AnalysisFormValues;
  config: CorrectionConfigValues;
  outcome: Outcome;
  source: FormSource;
  /** null unless a saved analysis is open. */
  reopened: ReopenedInfo | null;
};

export function blankViewState(defaults: DefaultCorrectionConfig): AnalysisViewInitial {
  return {
    values: initialAnalysisValues(),
    config: initialConfigValues(defaults),
    outcome: INITIAL_OUTCOME,
    source: MANUAL_SOURCE,
    reopened: null,
  };
}
