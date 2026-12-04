import type { FormSourceEvent } from "./sample-label";
import type { LinkedProperty } from "./property-link";
import { clearLocationsOnLinkChange } from "./plot-locations";
import type { PlotLocation } from "./sample-types";
import { shouldInterpret } from "./samples-load";
import { selectedSample, type SamplesState } from "./samples-state";

export type PlotTarget = { linked: LinkedProperty; state: SamplesState };

/** Positioning needs a signed-in user and a sampling linked to one of their properties (CA01). */
export function plotTarget(authenticated: boolean, linked: LinkedProperty | null, state: SamplesState | null): PlotTarget | null {
  if (!authenticated || !linked || !state) return null;
  return { linked, state };
}

const sameLocation = (a: PlotLocation | null, b: PlotLocation | null) => a?.lng === b?.lng && a?.lat === b?.lat;

export type PlotConfirmEffects = { source: FormSourceEvent | null; reinterpret: boolean };

/**
 * What the form must do after the positions are confirmed. The form source carries the selected plot's
 * position, so it is reloaded; and a plot interpreted before it was positioned is interpreted again,
 * which saves the new point (CA09). The average never carries a position.
 */
export function plotConfirmEffects(before: SamplesState, after: SamplesState, averageMode: boolean): PlotConfirmEffects {
  if (averageMode) return { source: null, reinterpret: false };
  const sample = selectedSample(after);
  const moved = !sameLocation(selectedSample(before).location, sample.location);
  return { source: { type: "sampleLoaded", sample }, reinterpret: moved && shouldInterpret(sample) };
}

/**
 * A new or removed link drops the positions. The form source carries the selected plot's position too,
 * so it is reloaded; otherwise the old point would travel with the new property (CA08). The average has none.
 */
export function linkChangeEffects(
  state: SamplesState | null,
  previous: LinkedProperty | null,
  next: LinkedProperty | null,
  averageMode: boolean,
): { state: SamplesState | null; source: FormSourceEvent | null } {
  const cleared = clearLocationsOnLinkChange(state, previous, next);
  if (!cleared || cleared === state || averageMode) return { state: cleared, source: null };
  return { state: cleared, source: { type: "sampleLoaded", sample: selectedSample(cleared) } };
}
