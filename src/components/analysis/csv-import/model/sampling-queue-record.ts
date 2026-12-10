import type { SamplingDocument, SamplingEntry, SamplingWriteResult } from "@/server/sampling/types";
import { forgetRecord, type QueueRecord, type QueueRegistry, type SamplingCopy } from "./sampling-queue-registry";
import { trackWrite } from "./sampling-sent-writes";
import type { SyncNoticeEvent } from "./sampling-sync-notice";
import { createSamplingSync, type SamplingSyncFailure } from "./sampling-sync-queue";

type Write<T> = Promise<SamplingWriteResult<T>>;

/** `userId` is whose the content is, so the server can refuse it in another account's session. */
export type SamplingLinkDeps = {
  save: (entry: SamplingEntry, userId: string | null) => Write<{ id: string; updatedAt?: Date }>;
  update: (id: string, document: SamplingDocument, userId: string | null) => Write<unknown>;
  onNotice: (event: SyncNoticeEvent) => void;
  /** Defaults to one of its own; the screen passes the tab's, which outlives it. */
  registry?: QueueRegistry;
};

export type Slot = { current: QueueRecord | null; records: QueueRegistry };

const writtenAt = (data: unknown): Date | null => (data as { updatedAt?: Date } | undefined)?.updatedAt ?? null;

/** Remembers the send in flight and when the saved version was written. */
function watch<T>(record: QueueRecord, call: Write<T>): Write<T> {
  record.inFlight = call.then(
    (result) => {
      const updatedAt = result.ok ? writtenAt(result.data) : null;
      if (updatedAt) record.base = updatedAt;
    },
    () => undefined,
  );
  return call;
}

/**
 * While it is the open sampling's, a queue's outcomes raise the notices. Once left, a failure is
 * tried once more and only then reported (CA14); one never created cannot be reached, so it is dropped.
 */
function report(slot: Slot, record: QueueRecord, event: SyncNoticeEvent): void {
  const { owner, queue } = record;
  if (event === "saved") record.retried = false;
  if (owner.current() === record) return owner.onNotice(event);
  if (event === "saved" || event === "not-found") return;
  if (event === "failed" && !record.retried) {
    record.retried = true;
    return queue.retry();
  }
  if (queue.currentId()) return owner.onNotice("previous-failed");
  forgetRecord(slot.records, record);
  owner.onNotice("lost");
}

const asEvent = (kind: SamplingSyncFailure): SyncNoticeEvent => (kind === "save" || kind === "update" ? "failed" : kind);

export const ownerOf = (slot: Slot, { onNotice }: SamplingLinkDeps): QueueRecord["owner"] => ({ current: () => slot.current, onNotice });

type Content = { userId: string | null; copy: SamplingCopy; base: Date | null };

/** A queue of its own, remembered in the registry. */
export function createRecord(slot: Slot, deps: SamplingLinkDeps, content: Content): QueueRecord {
  const queue = createSamplingSync({
    save: (entry) => watch(record, deps.save(entry, record.userId)),
    update: (id, document) => watch(record, trackWrite(record.sent, document, deps.update(id, document, record.userId))),
    onFailure: (kind) => report(slot, record, asEvent(kind)),
    onSuccess: () => report(slot, record, "saved"),
  });
  const record: QueueRecord = { ...content, queue, owner: ownerOf(slot, deps), inFlight: Promise.resolve(), retried: false, sent: [] };
  slot.records.add(record);
  return record;
}
