import type { LinkedProperty } from "./property-link";
import type { SamplesState } from "./samples-state";

/** A sampling keeps only the link it was imported with; without a sampling there is no link. */
export function linkForSampling(state: SamplesState | null, linked: LinkedProperty | null): LinkedProperty | null {
  return state ? linked : null;
}

/** The property id the interpretation carries: only with a link, and never when the history is skipped. */
export function propertyIdToSend(linked: LinkedProperty | null, skipHistory: boolean): string | undefined {
  if (skipHistory) return undefined;
  return linked?.id;
}

export type SamplingLinkEvent = { type: "applied"; state: SamplesState | null; linked: LinkedProperty | null } | { type: "discarded" };

/** The link after a sampling is applied (only what it was imported with) or discarded (none). */
export function linkAfter(event: SamplingLinkEvent): LinkedProperty | null {
  if (event.type === "discarded") return null;
  return linkForSampling(event.state, event.linked);
}
