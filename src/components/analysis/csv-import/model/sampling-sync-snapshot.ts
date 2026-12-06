import type { SamplingDocument } from "@/server/sampling/types";
import { ANALYSIS_FIELDS, type AnalysisFormValues } from "../../analysis-form-model";
import type { LinkedProperty } from "./property-link";
import { persistEdits } from "./samples-average-mode";
import { selectedSample, type SamplesState } from "./samples-state";

/** What the screen shows right now, including what is still only on the form. */
export type SamplingSnapshot = {
  state: SamplesState | null;
  linked: LinkedProperty | null;
  values: AnalysisFormValues;
  averageMode: boolean;
  /** The form was cleared and shows no sample until one is loaded again. */
  detached?: boolean;
};

/** The V% target is global to the screen: on its own it is not an edit of any sample. */
const TYPED_FIELDS = ANALYSIS_FIELDS.filter((field) => field !== "targetBaseSaturation");

/** The state as it must be saved: the form edits applied to the selected sample, if there are any. */
export function editedState(state: SamplesState, values: AnalysisFormValues, averageMode: boolean): SamplesState {
  const saved = selectedSample(state).values;
  const typed = TYPED_FIELDS.some((field) => values[field] !== saved[field]);
  return typed ? persistEdits(state, values, averageMode) : state;
}

/** Two documents with the same key need no rewrite: the V% target alone does not count. */
export function documentKey(document: SamplingDocument): string {
  const samples = document.samples.map((sample) => ({
    ...sample,
    values: { ...sample.values, targetBaseSaturation: undefined },
  }));
  return JSON.stringify({ ...document, samples });
}
