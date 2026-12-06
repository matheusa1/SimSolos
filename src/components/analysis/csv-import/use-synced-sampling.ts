"use client";

import { ptBR } from "@/i18n/pt-BR";
import type { LinkedProperty } from "./model/property-link";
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

/**
 * The sampling state plus its saving: importing creates a sampling, restoring adopts it, discarding
 * forgets it and changing the link rewrites it. The average mode and the selection are never saved.
 */
export function useSyncedSampling(deps: Deps) {
  const sampling = useSamplingState(deps);
  const { afterApply, afterDiscard, ...synced } = useSamplingSync();
  const { state, linkedProperty } = sampling;

  const applyFrom = (samples: Sample[], linked: LinkedProperty | null, origin: ApplyOrigin) =>
    afterApply(sampling.apply(samples, linked), linked, origin);
  const apply = (samples: Sample[], linked: LinkedProperty | null, fileName: string | null = null) =>
    applyFrom(samples, linked, { fileName });
  /** A sampling reopened from the history: rewritten in place, never saved again (CA06). */
  const restore = restoreFrom(sampling, applyFrom);
  const discard = () => {
    sampling.discard();
    afterDiscard();
  };
  const changeLink = (linked: LinkedProperty | null) =>
    synced.afterPlacement({ prev: state, next: sampling.changeLink(linked), prevLinked: linkedProperty, nextLinked: linked });
  return { ...sampling, ...synced, apply, restore, discard, changeLink };
}
