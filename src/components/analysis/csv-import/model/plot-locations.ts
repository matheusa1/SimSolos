import type { PlotLocation } from "./sample-types";
import type { SamplesState } from "./samples-state";

/** Only the id matters to know whether the linked property changed. */
type LinkRef = { id: string } | null;

function setLocation(state: SamplesState, id: string, location: PlotLocation | null): SamplesState {
  const samples = state.samples.map((sample) => (sample.id === id ? { ...sample, location } : sample));
  return { ...state, samples };
}

export const placeSample = (state: SamplesState, id: string, location: PlotLocation): SamplesState =>
  setLocation(state, id, location);

export const removeSample = (state: SamplesState, id: string): SamplesState => setLocation(state, id, null);

export function plotProgress(state: SamplesState): { placed: number; pending: number } {
  const placed = state.samples.filter((sample) => sample.location !== null).length;
  return { placed, pending: state.samples.length - placed };
}

export function clearLocations(state: SamplesState): SamplesState {
  return { ...state, samples: state.samples.map((sample) => ({ ...sample, location: null })) };
}

/** Positions belong to one property: any change of property (or removing it) clears them. */
export function clearLocationsOnLinkChange(state: SamplesState | null, previous: LinkRef, next: LinkRef): SamplesState | null {
  if (!state || previous?.id === next?.id) return state;
  return clearLocations(state);
}
