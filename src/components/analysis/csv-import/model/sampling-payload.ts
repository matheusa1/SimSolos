import {
  MAX_SAMPLE_TEXT,
  MAX_SAMPLING_NAME,
  type SamplingDocument,
  type SamplingEntry,
  type SamplingSampleEntry,
} from "@/server/sampling/types";
import { isPlottable } from "./plot-eligibility";
import type { LinkedProperty } from "./property-link";
import type { Sample } from "./sample-types";
import type { SamplesState } from "./samples-state";
import { cutText } from "./text-cut";

/** How a new sampling is called and the CSV it came from (null when built by hand). */
export type SamplingSource = { name: string; fileName: string | null };

/** Positions only count for a linked property and a placeable sample (CA05, CA12). */
function locationOf(sample: Sample, linked: LinkedProperty | null) {
  return linked && isPlottable(sample) ? sample.location : null;
}

/** Invalid values keep the raw CSV cell, which may be longer than what is saved. */
const cut = (text: string) => cutText(text, MAX_SAMPLE_TEXT);

const cutValues = (values: Sample["values"]) => Object.fromEntries(Object.entries(values).map(([key, value]) => [key, cut(value)]));

function toSampleEntry(sample: Sample, linked: LinkedProperty | null): SamplingSampleEntry {
  return {
    clientId: sample.id,
    name: cut(sample.name),
    status: sample.status,
    origin: sample.origin,
    values: cutValues(sample.values),
    calculated: [...sample.calculated],
    location: locationOf(sample, linked),
  };
}

/** The whole sampling as every rewrite sends it: name, link, samples and positions (CA07). */
export function toSamplingDocument(state: SamplesState, linked: LinkedProperty | null, name: string): SamplingDocument {
  return {
    name: cutText(name, MAX_SAMPLING_NAME),
    propertyId: linked?.id ?? null,
    samples: state.samples.map((sample) => toSampleEntry(sample, linked)),
  };
}

/** A new sampling to save, with a fresh key so its retries never save it twice (CA07). */
export function toSamplingEntry(state: SamplesState, linked: LinkedProperty | null, source: SamplingSource): SamplingEntry {
  return { clientKey: crypto.randomUUID(), fileName: source.fileName, ...toSamplingDocument(state, linked, source.name) };
}
