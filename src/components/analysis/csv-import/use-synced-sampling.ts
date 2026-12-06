"use client";

import { useEffect, useRef } from "react";
import { ptBR } from "@/i18n/pt-BR";
import type { LinkedProperty } from "./model/property-link";
import type { SamplingSnapshot } from "./model/sampling-sync-snapshot";
import type { Sample } from "./model/sample-types";
import type { SampleLoaderDeps } from "./use-sample-loader";
import { useSamplingState } from "./use-sampling-state";
import { useSamplingSync, type ApplyOrigin } from "./use-sampling-sync";

type Deps = SampleLoaderDeps & { updateLink: (linked: LinkedProperty | null) => void };

type ApplyFrom = (samples: Sample[], linked: LinkedProperty | null, origin: ApplyOrigin) => void;

type Restoring = {
  reload: ReturnType<typeof useSamplingSync>["reloadSampling"];
  applyFrom: ApplyFrom;
  setNotice: (notice: string) => void;
};

/** Puts what was read on the screen, which changes by itself, so it is announced. */
async function restoreInto(latest: { current: Restoring }, id: string): Promise<boolean> {
  const result = await latest.current.reload(id);
  if (!result) return true;
  const { applyFrom, setNotice } = latest.current;
  if (result.kind === "unavailable") {
    setNotice(ptBR.reopen.samplingUnavailable.title);
    return false;
  }
  const { content, updatedAt, outdated } = result;
  applyFrom([...content.samples], content.linked, { restoredId: id, name: content.name, updatedAt, outdated });
  setNotice(ptBR.csvImport.samples.restored);
  return true;
}

/** Reopens a saved sampling with its current content; false when it could not be read. */
function useRestore(current: Restoring) {
  // Applied after waiting: with what the screen holds then, not when it was asked.
  const latest = useRef(current);
  useEffect(() => {
    latest.current = current;
  });
  return (id: string) => restoreInto(latest, id);
}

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
  const restore = useRestore({ reload: synced.reloadSampling, applyFrom, setNotice: sampling.setNotice });
  const discard = () => {
    synced.closeSampling();
    sampling.discard();
  };
  return { ...sampling, ...synced, trackSampling, apply, restore, discard, clearSampling: sampling.discard };
}
