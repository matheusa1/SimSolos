"use client";

import { useState } from "react";
import { setAnalysisField, type AnalysisFieldName } from "./analysis-form-model";
import type { AnalysisViewInitial } from "./reopen/view-state";
import { useReopenedAnalysis } from "./reopen/use-reopened-analysis";

/** What the screen shows: report values, correction settings, last outcome and the open saved analysis. */
export function useAnalysisState(initial: AnalysisViewInitial, onCloseSaved: () => void) {
  const [values, setValues] = useState(initial.values);
  const [config, setConfig] = useState(initial.config);
  const [outcome, setOutcome] = useState(initial.outcome);
  const reopened = useReopenedAnalysis(initial, outcome, onCloseSaved);
  const setField = (name: AnalysisFieldName, value: string) => setValues((current) => setAnalysisField(current, name, value));

  return { values, setValues, setField, config, setConfig, outcome, setOutcome, reopened };
}
