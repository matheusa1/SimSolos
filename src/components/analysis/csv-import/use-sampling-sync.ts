"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { AccountState } from "@/components/auth/model/account-state";
import { useAccountState } from "@/components/auth/session/use-account-state";
import { saveSamplingAction, updateSamplingAction } from "@/server/sampling/actions";
import type { LinkedProperty } from "./model/property-link";
import { createSamplingSync, type SamplingSync, type SamplingSyncDeps } from "./model/sampling-sync-queue";
import { applySyncStep } from "./model/sampling-sync-plan";
import { defaultSamplingName } from "./model/sampling-name";
import { toSamplingDocument, toSamplingEntry } from "./model/sampling-payload";
import { needsSync } from "./model/sampling-sync";
import { NO_SYNC_NOTICE, syncNoticeAfter, type SyncNoticeEvent } from "./model/sampling-sync-notice";
import type { SamplesState } from "./model/samples-state";

/** Binds the Server Actions; a failure only shows a notice and never blocks the screen (CA02). */
function samplingSyncDeps(report: (event: SyncNoticeEvent) => void): SamplingSyncDeps {
  return {
    save: (entry) => saveSamplingAction(entry),
    update: (id, document) => updateSamplingAction(id, document),
    onFailure: (kind) => report(kind === "too-large" ? "too-large" : "failed"),
    onSuccess: () => report("saved"),
  };
}

/** Where the sampling came from: a CSV file, by hand, or reopened from the history with its saved name (CA09). */
export type ApplyOrigin = { fileName?: string | null; restoredId?: string; name?: string };

export type PlacementChange = {
  prev: SamplesState | null;
  next: SamplesState | null;
  prevLinked: LinkedProperty | null;
  nextLinked: LinkedProperty | null;
};

type Applied = { state: SamplesState | null; linked: LinkedProperty | null; origin: ApplyOrigin; name: string };

/** Starts or holds the saving of a sampling, adopts a restored one or forgets the id (CA07, CA09). */
function syncApplied(sync: SamplingSync, account: AccountState["status"], { state, linked, origin, name }: Applied): void {
  const step = applySyncStep(account, state, origin.restoredId);
  if (step.type === "adopt") return sync.adopt(step.id);
  if (step.type === "reset" || !state) return sync.reset();
  sync[step.type](toSamplingEntry(state, linked, { name, fileName: origin.fileName ?? null }));
}

/** While the account is loading the change goes to the held sampling; a visitor keeps nothing. */
function syncPlacement(sync: SamplingSync, account: AccountState["status"], change: PlacementChange, name: string): void {
  const { prev, next, prevLinked, nextLinked } = change;
  if (account === "anonymous") sync.reset();
  else if (next && needsSync(prev, next, prevLinked, nextLinked)) sync.push(toSamplingDocument(next, nextLinked, name));
}

/** The name the screen's sampling is saved with: the restored one, or the default of a new one (CA07). */
function nameOnApply(nameRef: RefObject<string>, origin: ApplyOrigin): string {
  nameRef.current = origin.name ?? defaultSamplingName(origin.fileName ?? null);
  return nameRef.current;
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
  const nameRef = useRef("");
  useHeldImport(sync, account);

  const afterApply = (state: SamplesState | null, linked: LinkedProperty | null, origin: ApplyOrigin = {}) => {
    report("reset");
    syncApplied(sync, account, { state, linked, origin, name: nameOnApply(nameRef, origin) });
  };
  const afterPlacement = (change: PlacementChange) => syncPlacement(sync, account, change, nameRef.current);
  const retrySync = () => syncRetry(sync, account);
  const afterDiscard = () => {
    report("reset");
    sync.reset();
  };
  return { afterApply, afterPlacement, afterDiscard, retrySync, syncNotice: notice, openSamplingId: sync.currentId, accountReady: account !== "loading" };
}
