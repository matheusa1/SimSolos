import type { AccountState } from "@/components/auth/model/account-state";
import type { SamplingEntry } from "@/server/sampling/types";
import type { SyncNoticeEvent } from "./sampling-sync-notice";
import { applySyncStep } from "./sampling-sync-plan";
import { createSamplingSync, type SamplingSync, type SamplingSyncDeps } from "./sampling-sync-queue";
import type { SamplesState } from "./samples-state";

export type SamplingLinkDeps = Pick<SamplingSyncDeps, "save" | "update"> & { onNotice: (event: SyncNoticeEvent) => void };

type Opening = {
  account: AccountState["status"];
  state: SamplesState;
  restoredId: string | undefined;
  entry: () => SamplingEntry;
};

/** `queues` keeps the closed ones that still have something to send. */
type Slot = { current: SamplingSync | null; queues: Set<SamplingSync> };

/**
 * A queue of its own. While it is the open sampling's, its outcomes raise the notices; once closed,
 * a failure is tried once more and only then reported, as the previous sampling's (CA14).
 */
function createSlotQueue(slot: Slot, { save, update, onNotice }: SamplingLinkDeps): SamplingSync {
  let retried = false;
  const report = (event: SyncNoticeEvent) => {
    if (event === "saved") retried = false;
    if (slot.current === queue) return onNotice(event);
    if (event === "saved" || event === "not-found") return;
    if (event !== "failed" || retried) return onNotice("previous-failed");
    retried = true;
    queue.retry();
  };
  const queue: SamplingSync = createSamplingSync({
    save,
    update,
    onFailure: (kind) => report(kind === "save" || kind === "update" ? "failed" : kind),
    onSuccess: () => report("saved"),
  });
  slot.queues.add(queue);
  return queue;
}

/** The queue still sending this sampling, so a reopened one never has two rewrites at once. */
function busyQueue(slot: Slot, id: string): SamplingSync | undefined {
  return [...slot.queues].find((queue) => queue.currentId() === id && queue.hasUnsaved());
}

/** Starts, holds or adopts the saving of a sampling; a visitor keeps nothing (CA07, CA13). */
function openIn(slot: Slot, deps: SamplingLinkDeps, { account, state, restoredId, entry }: Opening): void {
  slot.queues.forEach((queue) => !queue.hasUnsaved() && slot.queues.delete(queue));
  const step = applySyncStep(account, state, restoredId);
  if (step.type === "reset") return void (slot.current = null);
  const busy = step.type === "adopt" ? busyQueue(slot, step.id) : undefined;
  slot.current = busy ?? createSlotQueue(slot, deps);
  if (busy) return;
  if (step.type === "adopt") slot.current.adopt(step.id);
  else slot.current[step.type](entry());
}

/** Leaving the account: nothing else is sent, by the open sampling or the closed ones (CA13). */
function discardAll(slot: Slot): void {
  slot.queues.forEach((queue) => queue.reset());
  slot.queues.clear();
  slot.current = null;
}

/** One queue per sampling, so what a closed one still has to send keeps going to its own id. */
export function createQueueSlot(deps: SamplingLinkDeps) {
  const slot: Slot = { current: null, queues: new Set() };
  return {
    get: () => slot.current,
    drop: () => void (slot.current = null),
    open: (opening: Opening) => openIn(slot, deps, opening),
    discardAll: () => discardAll(slot),
    hasUnsaved: () => [...slot.queues].some((queue) => queue.hasUnsaved()),
  };
}
