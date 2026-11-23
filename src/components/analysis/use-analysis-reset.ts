"use client";

import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import { initialAnalysisValues, type AnalysisFormValues } from "./analysis-form-model";
import { initialConfigValues, type CorrectionConfigValues } from "./correction-config-model";

type ResetDeps = {
  defaults: DefaultCorrectionConfig;
  setValues: (values: AnalysisFormValues) => void;
  setConfig: (config: CorrectionConfigValues) => void;
  clearOutcome: () => void;
  /** Turns the samples average off without reloading a sample. */
  resetAverage: () => void;
};

/** Clears the form, settings and result, and turns the average off; the sampling, if any, stays. */
export function useAnalysisReset({ defaults, setValues, setConfig, clearOutcome, resetAverage }: ResetDeps) {
  return () => {
    resetAverage();
    setValues(initialAnalysisValues());
    setConfig(initialConfigValues(defaults));
    clearOutcome();
  };
}
