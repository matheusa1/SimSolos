import { MAX_SAMPLE_TEXT, type SamplingEntry, type SamplingPlacement, type SamplingSampleEntry } from "@/server/sampling/types";
import type { LinkedProperty } from "./property-link";
import type { Sample } from "./sample-types";
import type { SamplesState } from "./samples-state";

/** Positions only count for a linked property (CA05). */
function locationOf(sample: Sample, linked: LinkedProperty | null) {
  return linked ? sample.location : null;
}

/** Ends every cut text: what is left of an invalid value must never read as a number. */
const CUT_MARK = "\u2026";

/** Invalid values keep the raw CSV cell, which may be longer than what is saved. */
function cut(text: string): string {
  if (text.length <= MAX_SAMPLE_TEXT) return text;
  const kept = text.slice(0, MAX_SAMPLE_TEXT - CUT_MARK.length).replace(/[\uD800-\uDBFF]$/, "");
  return `${kept}${CUT_MARK}`;
}

const cutValues = (values: Sample["values"]) => Object.fromEntries(Object.entries(values).map(([key, value]) => [key, cut(value)]));

function toSampleEntry(sample: Sample, linked: LinkedProperty | null): SamplingSampleEntry {
  return {
    name: cut(sample.name),
    status: sample.status,
    values: cutValues(sample.values),
    calculated: [...sample.calculated],
    location: locationOf(sample, linked),
  };
}

export function toSamplingEntry(state: SamplesState, linked: LinkedProperty | null, fileName: string | null): SamplingEntry {
  return {
    clientKey: crypto.randomUUID(),
    fileName,
    propertyId: linked?.id ?? null,
    samples: state.samples.map((sample) => toSampleEntry(sample, linked)),
  };
}

export function toPlacement(state: SamplesState, linked: LinkedProperty | null): SamplingPlacement {
  return { propertyId: linked?.id ?? null, locations: state.samples.map((sample) => locationOf(sample, linked)) };
}
