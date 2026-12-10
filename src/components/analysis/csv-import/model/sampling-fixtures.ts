import { initialAnalysisValues } from "../../analysis-form-model";
import type { Sample } from "./sample-types";
import { createSamplesState, type SamplesState } from "./samples-state";

export function makeSample(position: number, overrides: Partial<Sample> = {}): Sample {
  return {
    id: `sample-${position}`,
    name: `Plot ${position}`,
    values: { ...initialAnalysisValues(), clayPercent: "30", phosphorus: "12" },
    origin: "csv",
    calculated: [],
    status: "ok",
    location: null,
    ...overrides,
  };
}

export function makeState(samples: Sample[]): SamplesState | null {
  return createSamplesState(samples);
}
