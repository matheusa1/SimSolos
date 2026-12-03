import type { LinkedProperty } from "./property-link";
import type { PlotLocation } from "./sample-types";
import type { SamplesState } from "./samples-state";

function sameLocation(a: PlotLocation | null, b: PlotLocation | null): boolean {
  return a === b || (a !== null && b !== null && a.lng === b.lng && a.lat === b.lat);
}

function sameList(prev: SamplesState, next: SamplesState): boolean {
  return prev.samples.length === next.samples.length && prev.samples.every((s, i) => sameLocation(s.location, next.samples[i]!.location));
}

/** Whether the link or any plot position differs: values and selection never need saving here. */
export function needsSync(
  prev: SamplesState | null,
  next: SamplesState | null,
  prevLinked: LinkedProperty | null,
  nextLinked: LinkedProperty | null,
): boolean {
  if ((prevLinked?.id ?? null) !== (nextLinked?.id ?? null)) return true;
  if (!prev || !next) return prev !== next;
  return !sameList(prev, next);
}
