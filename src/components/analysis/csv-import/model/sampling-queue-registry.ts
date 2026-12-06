import type { LinkedProperty } from "./property-link";
import type { SentWrites } from "./sampling-sent-writes";
import type { SyncNoticeEvent } from "./sampling-sync-notice";
import type { SamplingSync } from "./sampling-sync-queue";
import type { SamplesState } from "./samples-state";

/** What the screen held of a sampling when it last changed. */
export type SamplingCopy = { state: SamplesState; linked: LinkedProperty | null; name: string };

export type QueueRecord = {
  queue: SamplingSync;
  /** The account the content belongs to; null while it is not known yet. */
  userId: string | null;
  /** Who hears the outcomes: the screen alive now. */
  owner: { current: () => QueueRecord | null; onNotice: (event: SyncNoticeEvent) => void };
  copy: SamplingCopy;
  /** When the server version the copy builds on was written. */
  base: Date | null;
  /** The send in flight, if any; never rejects. */
  inFlight: Promise<unknown>;
  retried: boolean;
  sent: SentWrites;
};

/** Shared by every analysis screen of the tab, so leaving one does not lose track of its sending. */
export type QueueRegistry = Set<QueueRecord>;

export const createQueueRegistry = (): QueueRegistry => new Set();

/** The tab's own. */
export const tabRegistry = createQueueRegistry();

const recordsOf = (registry: QueueRegistry, id: string) => [...registry].filter((record) => record.queue.currentId() === id);

/** The record still holding something of this sampling not saved. */
export const findPending = (registry: QueueRegistry, id: string): QueueRecord | undefined =>
  recordsOf(registry, id).find((record) => record.queue.hasUnsaved());

/** Nothing else is sent for it. */
export function forgetRecord(registry: QueueRegistry, record: QueueRecord): void {
  record.queue.reset();
  registry.delete(record);
}

/** The screen still showing a deleted sampling is told, and its queue refuses what comes next. */
function dropDeleted(registry: QueueRegistry, record: QueueRecord): void {
  record.queue.markGone();
  registry.delete(record);
  if (record.owner.current() === record) record.owner.onNotice("not-found");
}

/** For a sampling that no longer exists (CA11). */
export function forgetSampling(registry: QueueRegistry, id: string): void {
  recordsOf(registry, id).forEach((record) => dropDeleted(registry, record));
}

/** Resolves once nothing of this sampling is being sent. */
export async function whenIdle(registry: QueueRegistry, id: string): Promise<void> {
  const sending = () => recordsOf(registry, id).filter((record) => record.queue.isSending());
  for (let busy = sending(); busy.length > 0; busy = sending()) {
    await Promise.all(busy.map((record) => record.inFlight));
  }
}
