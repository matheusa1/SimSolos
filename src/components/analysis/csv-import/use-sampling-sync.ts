"use client";

import { useEffect, useState } from "react";
import type { AccountState } from "@/components/auth/model/account-state";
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

/** Starts or holds the saving of an import, adopts a restored sampling or forgets the id (CA01, CA06). */
function syncApplied(sync: SamplingSync, account: AccountState["status"], { state, linked, origin }: Applied): void {
  const step = applySyncStep(account, state, origin.restoredId);
  if (step.type === "adopt") return sync.adopt(step.id);
  if (step.type === "reset" || !state) return sync.reset();
  sync[step.type](toSamplingEntry(state, linked, origin.fileName ?? null));
}

/** While the account is loading the change goes to the held import; a visitor keeps nothing. */
function syncPlacement(sync: SamplingSync, account: AccountState["status"], change: PlacementChange): void {
  const { prev, next, prevLinked, nextLinked } = change;
  if (account === "anonymous") sync.reset();
  else if (next && needsSync(prev, next, prevLinked, nextLinked)) sync.push(toPlacement(next, nextLinked));
}

function syncRetry(sync: SamplingSync, account: AccountState["status"]): void {
  if (account === "registered") sync.retry();
  else if (account === "anonymous") sync.reset();
}

/** Once the account is known, the held import is saved or forgotten. */
function useHeldImport(sync: SamplingSync, account: AccountState["status"]): void {
  useEffect(() => {
    if (account === "registered") sync.release();
    if (account === "anonymous") sync.reset();
  }, [sync, account]);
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
  useHeldImport(sync, account);

  const afterApply = (state: SamplesState | null, linked: LinkedProperty | null, origin: ApplyOrigin = {}) => {
    report("reset");
    syncApplied(sync, account, { state, linked, origin });
  };
  const afterPlacement = (change: PlacementChange) => syncPlacement(sync, account, change);
  const retrySync = () => syncRetry(sync, account);
  const afterDiscard = () => {
    report("reset");
    sync.reset();
  };
  return { afterApply, afterPlacement, afterDiscard, retrySync, syncNotice: notice, openSamplingId: sync.currentId, accountReady: account !== "loading" };
}
