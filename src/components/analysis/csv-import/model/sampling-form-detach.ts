import type { AnalysisFormValues } from "../../analysis-form-model";
import { editedState } from "./sampling-sync-snapshot";
import type { SamplesState } from "./samples-state";

/**
 * The state to keep when the form is about to be cleared: what was typed stays in the selected
 * sample, and nothing is taken from a form that showed no sample (average or already cleared).
 */
export function detachedState(state: SamplesState, values: AnalysisFormValues, formShowsNoSample: boolean): SamplesState {
  return editedState(state, values, formShowsNoSample);
}
