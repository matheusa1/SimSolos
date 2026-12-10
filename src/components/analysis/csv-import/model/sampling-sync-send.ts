import type { SamplingDocument, SamplingEntry, SamplingWriteResult } from "@/server/sampling/types";
import { isTooLarge, withDocument } from "./sampling-save-entry";
import type { Queue, SamplingSyncDeps, SamplingSyncFailure } from "./sampling-sync-state";

type Settled<T> = SamplingWriteResult<T> | { ok: false; reason?: undefined };

const asFailure = () => ({ ok: false }) as const;

function report(deps: SamplingSyncDeps, ok: boolean, kind: SamplingSyncFailure): void {
  if (ok) deps.onSuccess();
  else deps.onFailure(kind);
}

/** Settles to a result even when the call rejects (network down): a rejection is a failure too. */
function settle<T>(call: Promise<SamplingWriteResult<T>>): Promise<Settled<T>> {
  return call.catch(asFailure);
}

/** A deleted sampling is never recreated; any other failure keeps the document for a retry. */
function afterUpdate(queue: Queue, deps: SamplingSyncDeps, sent: SamplingDocument, result: Settled<unknown>): void {
  queue.updating = false;
  if (!result.ok && result.reason === "notFound") {
    Object.assign(queue, { gone: true, pending: null });
    return deps.onFailure("not-found");
  }
  if (!result.ok && !queue.pending) queue.unsent = sent;
  report(deps, result.ok, !result.ok && result.reason === "propertyNotFound" ? "property" : "update");
  send(queue, deps);
}

/** Sends the latest pending rewrite once the id is known and nothing else is in flight. */
export function send(queue: Queue, deps: SamplingSyncDeps): void {
  const { id, pending, generation } = queue;
  if (queue.saving || queue.updating || !id || !pending) return;
  // Sending it would only be refused: it stays pending, unsaved, until a later change fits.
  if (isTooLarge(pending)) return deps.onFailure("too-large");
  queue.pending = null;
  queue.updating = true;
  void settle(deps.update(id, pending)).then((result) => {
    if (generation === queue.generation) afterUpdate(queue, deps, pending, result);
  });
}

/** A failed creation is kept whole; one refused for its link goes again if the link already changed. */
function afterFailedSave(queue: Queue, deps: SamplingSyncDeps, entry: SamplingEntry, noProperty: boolean): void {
  const latest = queue.pending ? withDocument(entry, queue.pending) : entry;
  queue.pending = null;
  if (noProperty && latest.propertyId !== entry.propertyId) return save(queue, deps, latest);
  Object.assign(queue, { unsaved: latest, refusedProperty: noProperty ? entry.propertyId : null });
  deps.onFailure(noProperty ? "property" : "save");
}

function afterSave(queue: Queue, deps: SamplingSyncDeps, entry: SamplingEntry, result: Settled<{ id: string }>): void {
  queue.saving = false;
  if (!result.ok) return afterFailedSave(queue, deps, entry, result.reason === "propertyNotFound");
  queue.id = result.data.id;
  deps.onSuccess();
  send(queue, deps);
}

export function save(queue: Queue, deps: SamplingSyncDeps, entry: SamplingEntry): void {
  if (isTooLarge(entry)) {
    queue.oversized = entry;
    return deps.onFailure("too-large");
  }
  queue.saving = true;
  const { generation } = queue;
  void settle(deps.save(entry)).then((result) => {
    if (generation === queue.generation) afterSave(queue, deps, entry, result);
  });
}
