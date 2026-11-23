"use client";

import { useRef, useTransition } from "react";
import { useInterpretationOverrides } from "@/components/interpretation-overrides";
import { interpretAnalysisAction } from "@/server/analysis/actions";
import type { AnalysisFieldErrors, AnalysisResponse, AnalysisResult } from "@/server/analysis/interpret-analysis";
import { NO_ANALYSIS_ERRORS } from "./analysis-errors-model";
import { toRawInput, type AnalysisFormValues } from "./analysis-form-model";
import { toRawConfig, type CorrectionConfigValues } from "./correction-config-model";

export type Outcome = { fieldErrors: AnalysisFieldErrors; result: AnalysisResult | null };

export const INITIAL_OUTCOME: Outcome = { fieldErrors: NO_ANALYSIS_ERRORS, result: null };

/** A failed submission clears the previous result so it is never shown next to inputs it does not match. */
function outcomeOf(response: AnalysisResponse): Outcome {
  if (!response.ok) return { fieldErrors: response.fieldErrors, result: null };
  return { fieldErrors: NO_ANALYSIS_ERRORS, result: response.result };
}

/**
 * Sends the report, settings and this browser's customized interpretation bounds to the server.
 * Each request gets a ticket; a response whose ticket is no longer the latest (a newer request
 * started, or `invalidate` was called because the form moved to another sample) is discarded.
 */
export function useAnalysisSubmission(setOutcome: (outcome: Outcome) => void) {
  const [isPending, startTransition] = useTransition();
  const { overrides } = useInterpretationOverrides();
  const latestTicket = useRef(0);

  const invalidate = () => {
    latestTicket.current += 1;
  };

  const submitAnalysis = (values: AnalysisFormValues, config: CorrectionConfigValues) => {
    const rawInput = toRawInput(values);
    const rawConfig = toRawConfig(config);
    latestTicket.current += 1;
    const ticket = latestTicket.current;
    startTransition(async () => {
      const response = await interpretAnalysisAction(rawInput, rawConfig, overrides);
      if (ticket !== latestTicket.current) return;
      startTransition(() => setOutcome(outcomeOf(response)));
    });
  };
  return { isPending, submitAnalysis, invalidate };
}
