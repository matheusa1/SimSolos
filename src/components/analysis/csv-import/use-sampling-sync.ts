"use client";

import { useState } from "react";
import { useAccountState } from "@/components/auth/session/use-account-state";
import { ptBR } from "@/i18n/pt-BR";
import { saveSamplingAction, updateSamplingPlacementAction } from "@/server/sampling/actions";
import type { LinkedProperty } from "./model/property-link";
import { createSamplingSync, type SamplingSyncDeps } from "./model/sampling-sync-queue";
import { applySyncStep } from "./model/sampling-sync-plan";
import { toPlacement, toSamplingEntry } from "./model/sampling-payload";
import { needsSync } from "./model/sampling-sync";
import type { SamplesState } from "./model/samples-state";

/** Binds the Server Actions; a failure only shows a notice and never blocks the screen (CA02). */
function samplingSyncDeps(notify: (notice: string) => void): SamplingSyncDeps {
  return {
    save: (entry) => saveSamplingAction(entry),
    update: (id, placement) => updateSamplingPlacementAction(id, placement),
    onFailure: () => notify(ptBR.csvImport.samples.syncFailed),
  };
}

/** Where the sampling came from: a CSV file, or a sampling reopened from the history (CA06). */
export type ApplyOrigin = { fileName?: string | null; restoredId?: string };

export type PlacementChange = {
  prev: SamplesState | null;
  next: SamplesState | null;
  prevLinked: LinkedProperty | null;
  nextLinked: LinkedProperty | null;
};

/**
 * Saves the sampling of a signed-in user (CA01, CA02, CA06); a visitor triggers no call at all, and
 * leaving the account drops the id. The only place the client binds the sampling Server Actions.
 * `notify` must be stable (a state setter).
 */
export function useSamplingSync(notify: (notice: string) => void) {
  const [sync] = useState(() => createSamplingSync(samplingSyncDeps(notify)));
  const registered = useAccountState().status === "registered";

  const afterApply = (state: SamplesState | null, linked: LinkedProperty | null, origin: ApplyOrigin = {}) => {
    const step = applySyncStep(registered, state, origin.restoredId);
    if (step.type === "adopt") sync.adopt(step.id);
    else if (step.type === "start" && state) sync.start(toSamplingEntry(state, linked, origin.fileName ?? null));
    else sync.reset();
  };
  const afterPlacement = ({ prev, next, prevLinked, nextLinked }: PlacementChange) => {
    if (!registered) sync.reset();
    else if (next && needsSync(prev, next, prevLinked, nextLinked)) sync.push(toPlacement(next, nextLinked));
  };
  return { afterApply, afterPlacement, afterDiscard: sync.reset };
}
