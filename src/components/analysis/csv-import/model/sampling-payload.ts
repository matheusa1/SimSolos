import type { SamplingEntry, SamplingPlacement, SamplingSampleEntry } from "@/server/sampling/types";
import type { LinkedProperty } from "./property-link";
import type { Sample } from "./sample-types";
import type { SamplesState } from "./samples-state";

/** Positions only count for a linked property (CA05). */
function locationOf(sample: Sample, linked: LinkedProperty | null) {
  return linked ? sample.location : null;
}

function toSampleEntry(sample: Sample, linked: LinkedProperty | null): SamplingSampleEntry {
  return {
    name: sample.name,
    status: sample.status,
    values: { ...sample.values },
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
