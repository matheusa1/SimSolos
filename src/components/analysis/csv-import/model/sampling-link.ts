import type { PlotLocation } from "./sample-types";
import type { FormSource } from "./sample-label";
import type { LinkedProperty } from "./property-link";
import type { SamplesState } from "./samples-state";

/** A sampling keeps only the link it was imported with; without a sampling there is no link. */
export function linkForSampling(state: SamplesState | null, linked: LinkedProperty | null): LinkedProperty | null {
  return state ? linked : null;
}

/** Only what comes from the sampling (a sample or its average) carries the property; manual entries never do. */
export function propertyIdToSend(linked: LinkedProperty | null, source: FormSource, skipHistory: boolean): string | undefined {
  if (skipHistory || (source.kind !== "sample" && source.kind !== "average")) return undefined;
  return linked?.id;
}

/** Only a selected plot of a linked sampling sends its position; the average and manual entries never do (CA09). */
export function locationToSend(linked: LinkedProperty | null, source: FormSource, skipHistory: boolean): PlotLocation | undefined {
  if (skipHistory || !linked || source.kind !== "sample") return undefined;
  return source.location ?? undefined;
}

export type SamplingLinkEvent = { type: "applied"; state: SamplesState | null; linked: LinkedProperty | null } | { type: "discarded" };

/** The link after a sampling is applied (only what it was imported with) or discarded (none). */
export function linkAfter(event: SamplingLinkEvent): LinkedProperty | null {
  if (event.type === "discarded") return null;
  return linkForSampling(event.state, event.linked);
}
