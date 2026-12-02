import type { PlotLocation } from "./sample-types";
import type { SamplesState } from "./samples-state";

/** Positions being edited in the dialog; the sampling only changes on confirm. */
export type PlotDraft = Record<string, PlotLocation | null>;

export function openPlotDraft(state: SamplesState): PlotDraft {
  return Object.fromEntries(state.samples.map((sample) => [sample.id, sample.location]));
}

export const placeInDraft = (draft: PlotDraft, id: string, location: PlotLocation): PlotDraft => ({ ...draft, [id]: location });

export const removeFromDraft = (draft: PlotDraft, id: string): PlotDraft => ({ ...draft, [id]: null });

export function confirmPlotDraft(state: SamplesState, draft: PlotDraft): SamplesState {
  const samples = state.samples.map((sample) => ({ ...sample, location: draft[sample.id] ?? null }));
  return { ...state, samples };
}
