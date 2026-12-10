import type { SamplingDocument, SamplingEntry } from "@/server/sampling/types";
import { isTooLarge, MAX_SAVE_BYTES, withDocument } from "./sampling-save-entry";
import { save, send } from "./sampling-sync-send";
import { renew, type Queue, type SamplingSyncDeps } from "./sampling-sync-state";

export { MAX_SAVE_BYTES };
export type { SamplingSyncDeps, SamplingSyncFailure } from "./sampling-sync-state";

/** Importing always creates: the previous id is dropped and a late result of an older save is ignored. */
function start(queue: Queue, deps: SamplingSyncDeps, entry: SamplingEntry): void {
  renew(queue, null, false);
  save(queue, deps, entry);
}

/** Like an import, but nothing is sent until `release`. */
function hold(queue: Queue, entry: SamplingEntry): void {
  renew(queue, null, false);
  Object.assign(queue, { unsaved: entry, held: true });
}

/** Sends the held import, if there is one. */
function release(queue: Queue, deps: SamplingSyncDeps): void {
  if (!queue.held) return;
  queue.held = false;
  retry(queue, deps);
}

/** A sampling refused for its size is created as soon as a change makes it fit. */
function pushOversized(queue: Queue, deps: SamplingSyncDeps, entry: SamplingEntry): void {
  queue.oversized = isTooLarge(entry) ? entry : null;
  if (!queue.oversized) save(queue, deps, entry);
}

/** The unsent sampling takes the change; one refused for its link is sent once the link changes. */
function pushUnsaved(queue: Queue, deps: SamplingSyncDeps, entry: SamplingEntry): void {
  const relinked = queue.refusedProperty !== null && entry.propertyId !== queue.refusedProperty;
  Object.assign(queue, { unsaved: relinked ? null : entry, refusedProperty: relinked ? null : queue.refusedProperty });
  if (relinked) save(queue, deps, entry);
}

/** The saved sampling no longer exists: what is waiting or in flight is dropped, later pushes ignored. */
function markGone(queue: Queue): void {
  renew(queue, queue.id, false);
  queue.gone = true;
}

/** Something is still to be sent, being sent or failed. */
function hasUnsaved({ saving, updating, pending, unsaved, unsent, oversized }: Queue): boolean {
  return saving || updating || Boolean(pending ?? unsaved ?? unsent ?? oversized);
}

/** A rewrite that failed and is not being tried again right now. */
const hasFailed = ({ saving, updating, unsent }: Queue): boolean => !saving && !updating && unsent !== null;

const isSending = ({ saving, updating }: Queue): boolean => saving || updating;

/** A saved sampling's rewrite only waits with nothing in flight when it is too large to be sent. */
const isHeldBack = ({ id, saving, updating, pending }: Queue): boolean => !saving && !updating && id !== null && pending !== null;

/** A newer document replaces a failed one; without an id it waits for the save or its retry. */
function push(queue: Queue, deps: SamplingSyncDeps, document: SamplingDocument): void {
  if (queue.gone) return;
  if (queue.oversized) return pushOversized(queue, deps, withDocument(queue.oversized, document));
  if (queue.unsaved) return pushUnsaved(queue, deps, withDocument(queue.unsaved, document));
  Object.assign(queue, { pending: document, unsent: null });
  send(queue, deps);
}

/** Sends again whatever failed last, in its latest version; without a failure it does nothing. */
function retry(queue: Queue, deps: SamplingSyncDeps): void {
  const { unsaved, unsent } = queue;
  if (unsaved) {
    queue.unsaved = null;
    save(queue, deps, unsaved);
  } else if (unsent) push(queue, deps, unsent);
}

/**
 * Keeps one sampling saved: one save per sampling, then whole-document rewrites on its id.
 * Rewrites never overlap; those asked meanwhile collapse into the latest one. Without a sampling
 * (none yet or discarded) pushes are ignored. What failed is kept for `retry`.
 */
export function createSamplingSync(deps: SamplingSyncDeps) {
  const queue = { generation: 0 } as Queue;
  renew(queue, null, false);
  return {
    start: (entry: SamplingEntry) => start(queue, deps, entry),
    /** A restored sampling: later pushes rewrite it instead of creating another (CA06). */
    adopt: (id: string) => renew(queue, id, false),
    push: (document: SamplingDocument) => push(queue, deps, document),
    retry: () => retry(queue, deps),
    hold: (entry: SamplingEntry) => hold(queue, entry),
    release: () => release(queue, deps),
    reset: () => renew(queue, null, false),
    markGone: () => markGone(queue),
    currentId: () => queue.id,
    hasUnsaved: () => hasUnsaved(queue),
    isSending: () => isSending(queue),
    hasFailed: () => hasFailed(queue),
    isHeldBack: () => isHeldBack(queue),
  };
}

export type SamplingSync = ReturnType<typeof createSamplingSync>;
