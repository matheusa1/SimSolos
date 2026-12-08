import { ANALYSIS_FIELDS, type AnalysisFieldName, type AnalysisFormValues } from "../../analysis-form-model";
import { statusOf } from "./build-samples-status";
import { parseCsvNumber } from "./csv-number";
import { isPlottable } from "./plot-eligibility";
import type { Sample } from "./sample-types";

export type SamplesState = { samples: readonly Sample[]; selectedId: string };

const NUMERIC_FIELDS = ANALYSIS_FIELDS.filter((field) => field !== "potassiumUnit");

export function createSamplesState(samples: readonly Sample[]): SamplesState | null {
  const [first] = samples;
  return first ? { samples, selectedId: first.id } : null;
}

export const replaceSamples = createSamplesState;

export function discardSamples(): null {
  return null;
}

export function selectedIndex(state: SamplesState): number {
  return state.samples.findIndex((sample) => sample.id === state.selectedId);
}

export function selectedSample(state: SamplesState): Sample {
  const sample = state.samples[selectedIndex(state)];
  if (!sample) throw new Error("Selected sample is not in the list");
  return sample;
}

export function selectSample(state: SamplesState, id: string): SamplesState {
  return state.samples.some((sample) => sample.id === id) ? { ...state, selectedId: id } : state;
}

export function canSelectNext(state: SamplesState): boolean {
  return selectedIndex(state) < state.samples.length - 1;
}

export function canSelectPrevious(state: SamplesState): boolean {
  return selectedIndex(state) > 0;
}

function selectOffset(state: SamplesState, offset: number): SamplesState {
  const target = state.samples[selectedIndex(state) + offset];
  return target ? { ...state, selectedId: target.id } : state;
}

export const selectNext = (state: SamplesState): SamplesState => selectOffset(state, 1);

export const selectPrevious = (state: SamplesState): SamplesState => selectOffset(state, -1);

function hasNonNumericText(values: AnalysisFormValues): boolean {
  return NUMERIC_FIELDS.some((field) => values[field].trim() !== "" && parseCsvNumber(values[field]) === null);
}

function stillCalculated(sample: Sample, values: AnalysisFormValues): AnalysisFieldName[] {
  return sample.calculated.filter((field) => values[field] === sample.values[field]);
}

function applyEdit(sample: Sample, values: AnalysisFormValues): Sample {
  const status = statusOf(values, hasNonNumericText(values));
  // A manual sample that stops being complete cannot stay on the map (CA12).
  const location = isPlottable({ origin: sample.origin, status }) ? sample.location : null;
  return { ...sample, values, calculated: stillCalculated(sample, values), status, location };
}

export function updateSelectedValues(state: SamplesState, values: AnalysisFormValues): SamplesState {
  const samples = state.samples.map((sample) => (sample.id === state.selectedId ? applyEdit(sample, values) : sample));
  return { ...state, samples };
}

export function sampleCounts(state: SamplesState): { total: number; pending: number } {
  return { total: state.samples.length, pending: state.samples.filter((sample) => sample.status !== "ok").length };
}
