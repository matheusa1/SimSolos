import type { LinkedProperty } from "./property-link";
import type { SamplesState } from "./samples-state";

/** A sampling keeps only the link it was imported with; without a sampling there is no link. */
export function linkForSampling(state: SamplesState | null, linked: LinkedProperty | null): LinkedProperty | null {
  return state ? linked : null;
}
