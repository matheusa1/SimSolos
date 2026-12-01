"use client";

import { useCallback, useEffect, useRef, type FormEvent } from "react";
import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import { errorFocusTarget, INITIAL_OUTCOME } from "./analysis-outcome-model";
import { applyDraft } from "./correction-config-model";
import { useSamplesView } from "./csv-import/use-samples-view";
import type { AnalysisViewInitial } from "./reopen/view-state";
import { useAnalysisSubmission } from "./use-analysis-submission";
import { useAnalysisReset } from "./use-analysis-reset";
import { useAnalysisState } from "./use-analysis-state";
import { useConfigDraft } from "./use-config-draft";

/** Whole analysis screen state: report values, correction settings, modal draft, samples and last outcome. */
export function useAnalysisView(defaults: DefaultCorrectionConfig, initial: AnalysisViewInitial, onCloseSaved: () => void) {
  const { values, setValues, setField, config, setConfig, outcome, setOutcome, reopened } = useAnalysisState(initial, onCloseSaved);
  const { isPending, submitAnalysis, invalidate, updateSource } = useAnalysisSubmission(setOutcome, initial.source);
  const configDraft = useConfigDraft(values, config);
  const inputSummaryRef = useRef<HTMLDivElement>(null);
  const configSummaryRef = useRef<HTMLDivElement>(null);

  const clearOutcome = () => {
    invalidate();
    setOutcome(INITIAL_OUTCOME);
    reopened.close();
  };
  const samples = useSamplesView({
    values,
    setValues,
    clearOutcome,
    updateSource,
    interpret: (sampleValues) => submitAnalysis(sampleValues, config),
  });

  const focusFirstError = useCallback(() => {
    const target = errorFocusTarget(outcome, initial.outcome);
    if (target === null) return;
    const summaries = { input: inputSummaryRef, config: configSummaryRef };
    summaries[target].current?.focus();
  }, [outcome, initial.outcome]);

  useEffect(focusFirstError, [focusFirstError]);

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
    /** The saved analysis open on the form, with its warning; null when none is. */
    reopened: reopened.notice,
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
