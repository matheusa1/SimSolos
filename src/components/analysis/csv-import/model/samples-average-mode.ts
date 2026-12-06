import type { AnalysisFormValues } from "../../analysis-form-model";
import { averageSamples, type SamplesAverage } from "./samples-average";
import { updateSelectedValues, type SamplesState } from "./samples-state";

export type EnteredAverage = { state: SamplesState; average: SamplesAverage };

/**
 * The form edits belong to the selected sample, except while the average is on:
 * then the form shows the average and must never overwrite the sample.
 */
export function persistEdits(state: SamplesState, values: AnalysisFormValues, averageMode: boolean): SamplesState {
  return averageMode ? state : updateSelectedValues(state, values);
}

/** Saves the form edits into the selected sample, then averages; null when no sample can be averaged. */
export function enterAverage(state: SamplesState, formValues: AnalysisFormValues, formDetached = false): EnteredAverage | null {
  const saved = persistEdits(state, formValues, formDetached);
  const average = averageSamples(saved.samples, formValues.targetBaseSaturation);
  return average.available ? { state: saved, average } : null;
}

/**
 * Applies a selection move. Outside the average it saves the edits first and loads only when the
 * selection changed; with the average on the form shows the average, so the chosen sample always loads.
 */
export function resolveSelection(
  state: SamplesState,
  values: AnalysisFormValues,
  averageMode: boolean,
  move: (current: SamplesState) => SamplesState,
): { state: SamplesState; load: boolean } {
  const next = move(persistEdits(state, values, averageMode));
  return { state: next, load: averageMode || next.selectedId !== state.selectedId };
}
