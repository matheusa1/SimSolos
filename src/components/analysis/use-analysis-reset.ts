"use client";

import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import { initialAnalysisValues, type AnalysisFormValues } from "./analysis-form-model";
import { initialConfigValues, type CorrectionConfigValues } from "./correction-config-model";
import type { FormSourceEvent } from "./csv-import/model/sample-label";

type ResetDeps = {
  defaults: DefaultCorrectionConfig;
  setValues: (values: AnalysisFormValues) => void;
  setConfig: (config: CorrectionConfigValues) => void;
  clearOutcome: () => void;
  /** Turns the samples average off without reloading a sample. */
  resetAverage: () => void;
  updateSource: (event: FormSourceEvent) => void;
};

/**
 * Clears the form, settings and result, and turns the average off; the sampling, if any, stays,
 * but the cleared form no longer shows a sample, so no sample label is sent anymore.
 */
export function useAnalysisReset({ defaults, setValues, setConfig, clearOutcome, resetAverage, updateSource }: ResetDeps) {
  return () => {
    resetAverage();
    updateSource({ type: "formCleared" });
    setValues(initialAnalysisValues());
    setConfig(initialConfigValues(defaults));
    clearOutcome();
  };
}
