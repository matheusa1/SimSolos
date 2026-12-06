"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { SamplesView } from "../csv-import/use-samples-view";
import type { RestorableSampling, SamplingPageState } from "./sampling-page-state";
import { handledSamplingId, samplingRequestStep, shownConfirmation } from "./sampling-request";

type Deps = Pick<SamplesView, "reopening" | "state">;

const restoreWith = ({ restore }: SamplesView["reopening"]) => (sampling: RestorableSampling) =>
  restore(sampling.samples, sampling.linked, { id: sampling.id, name: sampling.name });

/**
 * Restores the sampling the address asks for once, as an import would (CA05); with another one on
 * the screen it waits for the replace confirmation, and cancelling keeps the current one (CA06).
 */
export function useReopenedSampling(request: SamplingPageState, { reopening, state }: Deps) {
  const [pending, setPending] = useState<RestorableSampling | null>(null);
  const handledId = useRef<string | null>(null);
  const restore = restoreWith(reopening);

  const onRequest = useEffectEvent(() => {
    const screen = { handledId: handledId.current, openId: reopening.openSamplingId(), hasSamples: state !== null };
    const step = samplingRequestStep(request, { ...screen, accountReady: reopening.accountReady });
    if (step.type === "wait") return;
    handledId.current = handledSamplingId(request);
    if (step.type === "apply") restore(step.sampling);
    if (step.type === "confirm") setPending(step.sampling);
  });
  useEffect(() => onRequest(), [request, reopening.accountReady]);
  const shown = shownConfirmation(pending, request);
  const confirm = () => {
    if (shown) restore(shown);
    setPending(null);
  };
  return { isOpen: shown !== null, confirm, cancel: () => setPending(null) };
}

export type ReopenedSamplingDialog = ReturnType<typeof useReopenedSampling>;
