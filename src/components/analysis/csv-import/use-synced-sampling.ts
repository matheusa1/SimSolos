"use client";

import type { LinkedProperty } from "./model/property-link";
import type { Sample } from "./model/sample-types";
import type { SampleLoaderDeps } from "./use-sample-loader";
import { useSamplingState } from "./use-sampling-state";
import { useSamplingSync, type ApplyOrigin } from "./use-sampling-sync";

type Deps = SampleLoaderDeps & { updateLink: (linked: LinkedProperty | null) => void };

/**
 * The sampling state plus its saving: importing creates a sampling, restoring adopts it, discarding
 * forgets it and changing the link rewrites it. The average mode and the selection are never saved.
 */
export function useSyncedSampling(deps: Deps) {
  const sampling = useSamplingState(deps);
  const sync = useSamplingSync(sampling.setNotice);
  const { state, linkedProperty } = sampling;

  const applyFrom = (samples: Sample[], linked: LinkedProperty | null, origin: ApplyOrigin) =>
    sync.afterApply(sampling.apply(samples, linked), linked, origin);
  const apply = (samples: Sample[], linked: LinkedProperty | null, fileName: string | null = null) =>
    applyFrom(samples, linked, { fileName });
  /** A sampling reopened from the history: rewritten in place, never saved again (CA06). */
  const restore = (samples: Sample[], linked: LinkedProperty | null, restoredId: string) =>
    applyFrom(samples, linked, { restoredId });
  const discard = () => {
    sampling.discard();
    sync.afterDiscard();
  };
  const changeLink = (linked: LinkedProperty | null) =>
    sync.afterPlacement({ prev: state, next: sampling.changeLink(linked), prevLinked: linkedProperty, nextLinked: linked });
  return { ...sampling, apply, restore, discard, changeLink, afterPlacement: sync.afterPlacement };
}
