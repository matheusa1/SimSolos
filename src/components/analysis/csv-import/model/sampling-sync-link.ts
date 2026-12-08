import type { AccountState } from "@/components/auth/model/account-state";
import type { SamplingEntry } from "@/server/sampling/types";
import { createRecord, ownerOf, type SamplingLinkDeps, type Slot } from "./sampling-queue-record";
import { createQueueRegistry, findPending, forgetRecord, type QueueRecord, type SamplingCopy } from "./sampling-queue-registry";
import { applySyncStep } from "./sampling-sync-plan";

export type { SamplingLinkDeps };

type Opening = {
  account: AccountState["status"];
  userId: string | null;
  copy: SamplingCopy;
  restoredId: string | undefined;
  base: Date | null;
  entry: () => SamplingEntry;
};

/** Never created and no longer on screen: there is no way to try it again, so the loss is said. */
function dropUnreachable(slot: Slot, { onNotice }: SamplingLinkDeps): void {
  slot.records.forEach((record) => {
    const { queue } = record;
    if (record === slot.current || queue.currentId() || queue.isSending() || !queue.hasUnsaved()) return;
    forgetRecord(slot.records, record);
    onNotice("lost");
  });
}

/** The queue still holding this sampling is taken over, so a reopened one never has two rewrites at once. */
function takeOver(slot: Slot, deps: SamplingLinkDeps, record: QueueRecord, copy: SamplingCopy): void {
  Object.assign(record, { owner: ownerOf(slot, deps), copy, retried: false });
  slot.current = record;
  // What failed stays kept: the screen shows it again, with the retry (CA14).
  if (record.queue.hasFailed()) deps.onNotice("failed");
  if (record.queue.isHeldBack()) deps.onNotice("too-large");
}

/** Starts, holds or adopts the saving of a sampling; a visitor keeps nothing (CA07, CA13). */
function openIn(slot: Slot, deps: SamplingLinkDeps, opening: Opening): void {
  const { account, userId, copy, restoredId, base, entry } = opening;
  slot.current = null;
  dropUnreachable(slot, deps);
  slot.records.forEach((record) => !record.queue.hasUnsaved() && slot.records.delete(record));
  const step = applySyncStep(account, copy.state, restoredId);
  if (step.type === "reset") return;
  const kept = step.type === "adopt" ? findPending(slot.records, step.id) : undefined;
  if (kept) return takeOver(slot, deps, kept, copy);
  slot.current = createRecord(slot, deps, { userId, copy, base });
  if (step.type === "adopt") slot.current.queue.adopt(step.id);
  else slot.current.queue[step.type](entry());
}

/**
 * The account is known: what another one left is forgotten and never sent; what a screen left behind
 * now reports here.
 */
function claim(slot: Slot, deps: SamplingLinkDeps, userId: string | null): void {
  slot.records.forEach((record) => {
    if (record.userId !== null && record.userId !== userId) return forgetRecord(slot.records, record);
    record.userId = userId;
    if (record !== slot.current) record.owner = ownerOf(slot, deps);
    record.queue.release();
  });
  dropUnreachable(slot, deps);
}

/** Leaving the account: nothing else is sent, by the open sampling or the closed ones (CA13). */
function discardAll(slot: Slot): void {
  slot.records.forEach((record) => forgetRecord(slot.records, record));
  slot.current = null;
}

/** One queue per sampling, so what a closed one still has to send keeps going to its own id. */
export function createQueueSlot(deps: SamplingLinkDeps) {
  const slot: Slot = { current: null, records: deps.registry ?? createQueueRegistry() };
  return {
    records: slot.records,
    get: () => slot.current?.queue ?? null,
    drop: () => void (slot.current = null),
    open: (opening: Opening) => openIn(slot, deps, opening),
    claim: (userId: string | null) => claim(slot, deps, userId),
    /** The screen changed: kept with the queue, for when it is reopened. */
    remember: (copy: SamplingCopy) => void (slot.current && (slot.current.copy = copy)),
    discardAll: () => discardAll(slot),
    hasUnsaved: () => [...slot.records].some((record) => record.queue.hasUnsaved()),
  };
}
