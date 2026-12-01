"use client";

import { useRef, useTransition } from "react";
import { useInterpretationOverrides } from "@/components/interpretation-overrides";
import { interpretAnalysisAction } from "@/server/analysis/actions";
import { outcomeOf, type Outcome } from "./analysis-outcome-model";
import { toRawInput, type AnalysisFormValues } from "./analysis-form-model";
import { toRawConfig, type CorrectionConfigValues } from "./correction-config-model";
import type { FormSource } from "./csv-import/model/sample-label";
import { useFormSource } from "./use-form-source";

export { INITIAL_OUTCOME, type Outcome } from "./analysis-outcome-model";

/**
 * Sends the report, settings, this browser's customized interpretation bounds and the identification
 * of the sample on the form to the server. Each request gets a ticket; a response whose ticket is no
 * longer the latest (a newer request started, or `invalidate` was called because the form moved to
 * another sample) is discarded.
 */
export function useAnalysisSubmission(setOutcome: (outcome: Outcome) => void, initialSource: FormSource) {
  const [isPending, startTransition] = useTransition();
  const { overrides } = useInterpretationOverrides();
  const latestTicket = useRef(0);
  const { updateSource, currentLabel } = useFormSource(initialSource);
  const invalidate = () => {
    latestTicket.current += 1;
  };

  const submitAnalysis = (values: AnalysisFormValues, config: CorrectionConfigValues) => {
    const args = [toRawInput(values), toRawConfig(config), overrides, currentLabel()] as const;
    const ticket = ++latestTicket.current;
    startTransition(async () => {
      const response = await interpretAnalysisAction(...args);
      if (ticket !== latestTicket.current) return;
      startTransition(() => setOutcome(outcomeOf(response)));
    });
  };
  return { isPending, submitAnalysis, invalidate, updateSource };
}
