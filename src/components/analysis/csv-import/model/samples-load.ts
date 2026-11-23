import type { AnalysisFieldName, AnalysisFormValues } from "../../analysis-form-model";
import type { Sample } from "./sample-types";

/** The V% target is global, so any loaded sample uses the one currently set, not the one it carried. */
export function valuesForSample(sampleValues: AnalysisFormValues, currentTargetBaseSaturation: string): AnalysisFormValues {
  return { ...sampleValues, targetBaseSaturation: currentTargetBaseSaturation };
}

/** Only complete, valid samples are interpreted without the user asking. */
export function shouldInterpret(sample: Sample): boolean {
  return sample.status === "ok";
}

/** Calculated fields the user has not touched on the form since the sample was loaded. */
export function activeCalculated(sample: Sample, values: AnalysisFormValues): AnalysisFieldName[] {
  return sample.calculated.filter((field) => values[field] === sample.values[field]);
}
