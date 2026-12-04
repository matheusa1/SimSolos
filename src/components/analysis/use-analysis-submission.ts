"use client";

import { useRef, useTransition } from "react";
import { SOURCE_READY_TIMEOUT_MS } from "@/components/account-data/model/timeouts";
import { useInterpretationOverrides } from "@/components/interpretation-overrides";
import { interpretAnalysisAction } from "@/server/analysis/actions";
import type { Outcome } from "./analysis-outcome-model";
import { toRawInput, type AnalysisFormValues } from "./analysis-form-model";
import { toRawConfig, type CorrectionConfigValues } from "./correction-config-model";
import type { FormSource } from "./csv-import/model/sample-label";
import { locationToSend, propertyIdToSend } from "./csv-import/model/sampling-link";
import { interpretWhileLatest, type InterpretationRequest, type SentOverrides } from "./interpretation-request";
import { useFormSource } from "./use-form-source";

export { INITIAL_OUTCOME, type Outcome } from "./analysis-outcome-model";

const locationOption = ({ linked, source }: InterpretationRequest, skipHistory: boolean) => {
  const location = locationToSend(linked, source, skipHistory);
  return location ? { location } : {};
};

/** The Server Action, with the bounds of the active source and for whom they were prepared (CA18). */
const interpret = (request: InterpretationRequest, { overrides, skipHistory, expectedUserId }: SentOverrides) =>
  interpretAnalysisAction(request.input, request.config, overrides, request.sampleLabel, {
    skipHistory,
    expectedUserId,
    propertyId: propertyIdToSend(request.linked, request.source, skipHistory),
    ...locationOption(request, skipHistory),
  });

/**
 * Sends the report, settings, the customized bounds of the active source (this browser or the
 * account, waited for while loading, CA20/CA23) and the identification of the sample on the form.
 * Each request gets a ticket; a response whose ticket is no longer the latest (a newer request
 * started, or `invalidate` was called because the form moved to another sample) is discarded.
 */
export function useAnalysisSubmission(setOutcome: (outcome: Outcome) => void, initialSource: FormSource) {
  const [isPending, startTransition] = useTransition();
  const { prepare } = useInterpretationOverrides();
  const latestTicket = useRef(0);
  const { updateSource, updateLink, currentLabel, currentLink, currentSource } = useFormSource(initialSource);
  const invalidate = () => {
    latestTicket.current += 1;
  };

  const submitAnalysis = (values: AnalysisFormValues, config: CorrectionConfigValues) => {
    const request = { input: toRawInput(values), config: toRawConfig(config), sampleLabel: currentLabel(), linked: currentLink(), source: currentSource() };
    const ticket = ++latestTicket.current;
    startTransition(async () => {
      const isLatest = () => ticket === latestTicket.current;
      const outcome = await interpretWhileLatest(request, { prepare: () => prepare(SOURCE_READY_TIMEOUT_MS), interpret, isLatest });
      if (outcome) startTransition(() => setOutcome(outcome));
    });
  };
  return { isPending, submitAnalysis, invalidate, updateSource, updateLink };
}
