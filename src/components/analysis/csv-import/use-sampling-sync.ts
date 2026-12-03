"use client";

import { useState } from "react";
import { useAccountState } from "@/components/auth/session/use-account-state";
import { saveSamplingAction, updateSamplingPlacementAction } from "@/server/sampling/actions";
import type { LinkedProperty } from "./model/property-link";
import { createSamplingSync, type SamplingSync, type SamplingSyncDeps } from "./model/sampling-sync-queue";
import { applySyncStep } from "./model/sampling-sync-plan";
import { toPlacement, toSamplingEntry } from "./model/sampling-payload";
import { needsSync } from "./model/sampling-sync";
import { NO_SYNC_NOTICE, syncNoticeAfter, type SyncNoticeEvent } from "./model/sampling-sync-notice";
import type { SamplesState } from "./model/samples-state";

/** Binds the Server Actions; a failure only shows a notice and never blocks the screen (CA02). */
function samplingSyncDeps(report: (event: SyncNoticeEvent) => void): SamplingSyncDeps {
  return {
    save: (entry) => saveSamplingAction(entry),
    update: (id, placement) => updateSamplingPlacementAction(id, placement),
    onFailure: (kind) => report(kind === "too-large" ? "too-large" : "failed"),
    onSuccess: () => report("saved"),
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

type Applied = { state: SamplesState | null; linked: LinkedProperty | null; origin: ApplyOrigin };

/** Starts saving an import, adopts a restored sampling or forgets the id (CA01, CA06). */
function syncApplied(sync: SamplingSync, registered: boolean, { state, linked, origin }: Applied): void {
  const step = applySyncStep(registered, state, origin.restoredId);
  if (step.type === "adopt") sync.adopt(step.id);
  else if (step.type === "start" && state) sync.start(toSamplingEntry(state, linked, origin.fileName ?? null));
  else sync.reset();
}

/** The visible notice about saving, kept apart from the transient announcements (CA02). */
function useSyncNotice() {
  const [notice, setNotice] = useState(NO_SYNC_NOTICE);
  const [report] = useState(() => (event: SyncNoticeEvent) => setNotice((current) => syncNoticeAfter(current, event)));
  return { notice, report };
}

/**
 * Saves the sampling of a signed-in user (CA01, CA02, CA06); a visitor triggers no call at all, and
 * leaving the account drops the id. The only place the client binds the sampling Server Actions.
 */
export function useSamplingSync() {
  const { notice, report } = useSyncNotice();
  const [sync] = useState(() => createSamplingSync(samplingSyncDeps(report)));
  const account = useAccountState().status;
  const registered = account === "registered";

  const afterApply = (state: SamplesState | null, linked: LinkedProperty | null, origin: ApplyOrigin = {}) => {
    report("reset");
    syncApplied(sync, registered, { state, linked, origin });
  };
  const afterPlacement = ({ prev, next, prevLinked, nextLinked }: PlacementChange) => {
    if (!registered) sync.reset();
    else if (next && needsSync(prev, next, prevLinked, nextLinked)) sync.push(toPlacement(next, nextLinked));
  };
  const retrySync = () => {
    if (registered) sync.retry();
    else sync.reset();
  };
  const afterDiscard = () => {
    report("reset");
    sync.reset();
  };
  return { afterApply, afterPlacement, afterDiscard, retrySync, syncNotice: notice, openSamplingId: sync.currentId, accountReady: account !== "loading" };
}
