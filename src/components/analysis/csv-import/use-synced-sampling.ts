"use client";

import { useEffect } from "react";
import { ptBR } from "@/i18n/pt-BR";
import type { LinkedProperty } from "./model/property-link";
import type { SamplingSnapshot } from "./model/sampling-sync-snapshot";
import type { Sample } from "./model/sample-types";
import type { SampleLoaderDeps } from "./use-sample-loader";
import { useSamplingState } from "./use-sampling-state";
import { useSamplingSync, type ApplyOrigin } from "./use-sampling-sync";

type Deps = SampleLoaderDeps & { updateLink: (linked: LinkedProperty | null) => void };

type ApplyFrom = (samples: Sample[], linked: LinkedProperty | null, origin: ApplyOrigin) => void;

/** The saved sampling being reopened: rewrites keep its id and its name (CA09). */
type RestoredRef = { id: string; name: string };

/** The screen changes by itself on a restore, so it is announced (an import follows the user's own action). */
const restoreFrom = (sampling: ReturnType<typeof useSamplingState>, applyFrom: ApplyFrom) => (samples: Sample[], linked: LinkedProperty | null, restored: RestoredRef) => {
  applyFrom(samples, linked, { restoredId: restored.id, name: restored.name });
  sampling.setNotice(ptBR.csvImport.samples.restored);
};

/** Reports every change on screen, form edits included; the saving decides whether it matters (CA07). */
function useTrackedSampling(track: (snapshot: SamplingSnapshot) => void, { state, linked, values, averageMode, detached }: SamplingSnapshot): void {
  useEffect(() => track({ state, linked, values, averageMode, detached }), [track, state, linked, values, averageMode, detached]);
}

/**
 * The sampling state plus its saving: importing creates a sampling, restoring adopts it, discarding
 * closes it and any later change rewrites it.
 */
export function useSyncedSampling(deps: Deps) {
  const sampling = useSamplingState(deps);
  const { openSampling, trackSampling, ...synced } = useSamplingSync();
  const { state, linkedProperty: linked, averageMode } = sampling;
  useTrackedSampling(trackSampling, { state, linked, values: deps.values, averageMode, detached: sampling.formDetached });

  const applyFrom = (samples: Sample[], linked: LinkedProperty | null, origin: ApplyOrigin) =>
    openSampling(sampling.apply(samples, linked), linked, origin);
  const apply = (samples: Sample[], linked: LinkedProperty | null, fileName: string | null = null) =>
    applyFrom(samples, linked, { fileName });
  /** A sampling reopened from the history: rewritten in place, never saved again (CA07). */
  const restore = restoreFrom(sampling, applyFrom);
  const discard = () => {
    synced.closeSampling();
    sampling.discard();
  };
  return { ...sampling, ...synced, trackSampling, apply, restore, discard };
}
