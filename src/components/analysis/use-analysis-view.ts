"use client";

import { useCallback, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useInterpretationOverrides } from "@/components/interpretation-overrides";
import { interpretAnalysisAction } from "@/server/analysis/actions";
import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import type { AnalysisFieldErrors, AnalysisResponse, AnalysisResult } from "@/server/analysis/interpret-analysis";
import { NO_ANALYSIS_ERRORS, firstErrorTarget } from "./analysis-errors-model";
import {
  initialAnalysisValues,
  setAnalysisField,
  toRawInput,
  type AnalysisFieldName,
  type AnalysisFormValues,
} from "./analysis-form-model";
import {
  applyDraft,
  createDraft,
  initialConfigValues,
  selectConfigProduct,
  toRawConfig,
  updateConfigField,
  type ConfigDraft,
  type ConfigSection,
  type CorrectionConfigValues,
} from "./correction-config-model";

type Outcome = { fieldErrors: AnalysisFieldErrors; result: AnalysisResult | null };

const INITIAL_OUTCOME: Outcome = { fieldErrors: NO_ANALYSIS_ERRORS, result: null };

/** A failed submission clears the previous result so it is never shown next to inputs it does not match. */
function outcomeOf(response: AnalysisResponse): Outcome {
  if (!response.ok) return { fieldErrors: response.fieldErrors, result: null };
  return { fieldErrors: NO_ANALYSIS_ERRORS, result: response.result };
}

/** Configuration modal: edits live in a draft committed only on "Aplicar". */
function useConfigDraft(values: AnalysisFormValues, config: CorrectionConfigValues) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<ConfigDraft>(() => createDraft(values, config));

  const open = () => {
    setDraft(createDraft(values, config));
    setIsOpen(true);
  };
  const close = () => setIsOpen(false);
  const setOpen = (next: boolean) => (next ? open() : close());
  const setTarget = (value: string) => setDraft((current) => ({ ...current, targetBaseSaturation: value }));
  const setParam = (section: ConfigSection, name: string, value: string) =>
    setDraft((current) => ({ ...current, config: updateConfigField(current.config, section, name, value) }));
  const setProduct = (section: ConfigSection, productId: string) =>
    setDraft((current) => ({ ...current, config: selectConfigProduct(current.config, section, productId) }));

  return { isOpen, draft, open, close, setOpen, setTarget, setParam, setProduct };
}

/** Sends the report, settings and this browser's customized interpretation bounds to the server. */
function useAnalysisSubmission(setOutcome: (outcome: Outcome) => void) {
  const [isPending, startTransition] = useTransition();
  const { overrides } = useInterpretationOverrides();
  const submitAnalysis = (values: AnalysisFormValues, config: CorrectionConfigValues) => {
    const rawInput = toRawInput(values);
    const rawConfig = toRawConfig(config);
    startTransition(async () => {
      const response = await interpretAnalysisAction(rawInput, rawConfig, overrides);
      startTransition(() => setOutcome(outcomeOf(response)));
    });
  };
  return { isPending, submitAnalysis };
}

/** Whole analysis screen state: report values, correction settings, modal draft and last outcome. */
export function useAnalysisView(defaults: DefaultCorrectionConfig) {
  const [values, setValues] = useState<AnalysisFormValues>(initialAnalysisValues);
  const [config, setConfig] = useState<CorrectionConfigValues>(() => initialConfigValues(defaults));
  const [outcome, setOutcome] = useState<Outcome>(INITIAL_OUTCOME);
  const { isPending, submitAnalysis } = useAnalysisSubmission(setOutcome);
  const configDraft = useConfigDraft(values, config);
  const inputSummaryRef = useRef<HTMLDivElement>(null);
  const configSummaryRef = useRef<HTMLDivElement>(null);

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

  const reset = () => {
    setValues(initialAnalysisValues());
    setConfig(initialConfigValues(defaults));
    setOutcome(INITIAL_OUTCOME);
  };

  return {
    values,
    fieldErrors: outcome.fieldErrors,
    result: outcome.result,
    isPending,
    inputSummaryRef,
    configSummaryRef,
    setField,
    submit,
    reset,
    configDialog: { ...configDraft, apply: applyConfig },
  };
}

/** View state without the summary refs, which are passed on their own (refs are not render data). */
export type AnalysisViewState = Omit<ReturnType<typeof useAnalysisView>, "inputSummaryRef" | "configSummaryRef">;
export type ConfigDialogState = AnalysisViewState["configDialog"];
