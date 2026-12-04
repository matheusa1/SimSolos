"use client";

import type { AnalysisFormValues } from "../analysis-form-model";
import type { FormSourceEvent } from "./model/sample-label";
import { shouldInterpret, valuesForSample } from "./model/samples-load";
import { selectedSample, type SamplesState } from "./model/samples-state";

export type SampleLoaderDeps = {
  values: AnalysisFormValues;
  setValues: (values: AnalysisFormValues) => void;
  /** Drops the previous result and ignores any interpretation still in flight. */
  clearOutcome: () => void;
  interpret: (values: AnalysisFormValues) => void;
  /** Identifies what the form shows, sent with the next interpretations (history sample label). */
  updateSource: (event: FormSourceEvent) => void;
};

/** Shows the selected sample on the form with the current V% target; valid ones are interpreted. */
export function useSampleLoader({ values, setValues, clearOutcome, interpret, updateSource }: SampleLoaderDeps) {
  return (next: SamplesState) => {
    const sample = selectedSample(next);
    const loaded = valuesForSample(sample.values, values.targetBaseSaturation);
    setValues(loaded);
    updateSource({ type: "sampleLoaded", sample });
    clearOutcome();
    if (shouldInterpret(sample)) interpret(loaded);
  };
}
