import type { SavedSample, SavedSampling } from "@/server/sampling/get-sampling";
import { ANALYSIS_FIELDS, initialAnalysisValues, type AnalysisFieldName, type AnalysisFormValues } from "../../analysis-form-model";
import type { LinkedProperty } from "./property-link";
import type { Sample } from "./sample-types";
import { createSamplesState, type SamplesState } from "./samples-state";

const isField = (name: string): name is AnalysisFieldName => (ANALYSIS_FIELDS as readonly string[]).includes(name);

/** Missing fields become empty and unknown keys (a future format) are ignored. */
function restoreValues(saved: Record<string, string>): AnalysisFormValues {
  const values = initialAnalysisValues();
  for (const [name, value] of Object.entries(saved)) {
    if (isField(name)) values[name] = value;
  }
  return values;
}

/** The saved client id and origin come back as they were, so rewrites keep pointing at the same samples. */
function restoreSample(saved: SavedSample): Sample {
  return {
    id: saved.clientId,
    origin: saved.origin,
    name: saved.name,
    values: restoreValues(saved.values),
    calculated: saved.calculated.filter(isField),
    status: saved.status,
    location: saved.location,
  };
}

export type RestoredSampling = { state: SamplesState | null; linked: LinkedProperty | null; name: string };

/** A saved sampling back on the screen: its name, samples, link and positions (CA09). */
export function restoreSampling(saved: SavedSampling): RestoredSampling {
  const linked = saved.propertyId ? { id: saved.propertyId, name: saved.propertyName ?? "" } : null;
  return { state: createSamplesState(saved.samples.map(restoreSample)), linked, name: saved.name };
}
