"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import { firstErrorTarget } from "./analysis-errors-model";
import { initialAnalysisValues, setAnalysisField, type AnalysisFieldName, type AnalysisFormValues } from "./analysis-form-model";
import { applyDraft, initialConfigValues, type CorrectionConfigValues } from "./correction-config-model";
import { useSamplesView } from "./csv-import/use-samples-view";
import { INITIAL_OUTCOME, useAnalysisSubmission, type Outcome } from "./use-analysis-submission";
import { useAnalysisReset } from "./use-analysis-reset";
import { useConfigDraft } from "./use-config-draft";

/** Whole analysis screen state: report values, correction settings, modal draft, samples and last outcome. */
export function useAnalysisView(defaults: DefaultCorrectionConfig) {
  const [values, setValues] = useState<AnalysisFormValues>(initialAnalysisValues);
  const [config, setConfig] = useState<CorrectionConfigValues>(() => initialConfigValues(defaults));
  const [outcome, setOutcome] = useState<Outcome>(INITIAL_OUTCOME);
  const { isPending, submitAnalysis, invalidate, updateSource } = useAnalysisSubmission(setOutcome);
  const configDraft = useConfigDraft(values, config);
  const inputSummaryRef = useRef<HTMLDivElement>(null);
  const configSummaryRef = useRef<HTMLDivElement>(null);

  const clearOutcome = () => {
    invalidate();
    setOutcome(INITIAL_OUTCOME);
  };
  const samples = useSamplesView({
    values,
    setValues,
    clearOutcome,
    updateSource,
    interpret: (sampleValues) => submitAnalysis(sampleValues, config),
  });

  const focusFirstError = useCallback(() => {
    const target = firstErrorTarget(outcome.fieldErrors);
    if (target === null) return;
    const summaries = { input: inputSummaryRef, config: configSummaryRef };
    summaries[target].current?.focus();
  }, [outcome]);

  useEffect(focusFirstError, [focusFirstError]);

  const setField = (name: AnalysisFieldName, value: string) => setValues((current) => setAnalysisField(current, name, value));

  const applyConfig = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const applied = applyDraft(values, configDraft.draft);
    setValues(applied.values);
    setConfig(applied.config);
    configDraft.close();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitAnalysis(values, config);
  };

  const reset = useAnalysisReset({ defaults, setValues, setConfig, clearOutcome, resetAverage: samples.resetAverage, updateSource });

  return {
    values,
    fieldErrors: outcome.fieldErrors,
    result: outcome.result,
    /** Whether the shown result was saved in the history (CA02, CA12); null without a result. */
    historyStatus: outcome.historyStatus,
    isPending,
    inputSummaryRef,
    configSummaryRef,
    setField,
    submit,
    reset,
    samples,
    configDialog: { ...configDraft, apply: applyConfig },
  };
}

/** View state without the summary refs, which are passed on their own (refs are not render data). */
export type AnalysisViewState = Omit<ReturnType<typeof useAnalysisView>, "inputSummaryRef" | "configSummaryRef">;
export type ConfigDialogState = AnalysisViewState["configDialog"];
