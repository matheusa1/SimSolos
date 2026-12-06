import type { AccountResult } from "@/server/account/with-account";
import type { SavedSampling } from "@/server/sampling/get-sampling";
import type { LinkedProperty } from "./property-link";
import type { Sample } from "./sample-types";
import { findPending, forgetRecord, forgetSampling, whenIdle, type QueueRecord, type QueueRegistry } from "./sampling-queue-registry";
import { restoreSampling } from "./sampling-restore";
import { wasSentByUs } from "./sampling-sent-writes";

export type LoadSampling = (id: string) => Promise<AccountResult<SavedSampling>>;

export type RestoredContent = { samples: readonly Sample[]; linked: LinkedProperty | null; name: string };

export type Reloaded =
  | { kind: "unavailable" }
  /** `outdated`: changes not saved here were given up for a newer saved version. */
  | { kind: "restore"; content: RestoredContent; updatedAt: Date | null; outdated: boolean };

function fromServer(saved: SavedSampling, outdated: boolean): Reloaded {
  const { state, linked, name } = restoreSampling(saved);
  return { kind: "restore", content: { samples: state?.samples ?? [], linked, name }, updatedAt: saved.updatedAt, outdated };
}

/** A newer server version is someone else's, unless it is a write of ours whose response was lost. */
function isOutdated(record: QueueRecord, saved: SavedSampling): boolean {
  if (!record.base || saved.updatedAt.getTime() <= record.base.getTime()) return false;
  if (!wasSentByUs(record.sent, saved)) return true;
  record.base = saved.updatedAt;
  return false;
}

/** The server version, unless changes not saved yet build on it; a newer one is never written over. */
function choose(registry: QueueRegistry, saved: SavedSampling): Reloaded {
  const record = findPending(registry, saved.id);
  if (!record) return fromServer(saved, false);
  if (isOutdated(record, saved)) {
    forgetRecord(registry, record);
    return fromServer(saved, true);
  }
  const { state, linked, name } = record.copy;
  return { kind: "restore", content: { samples: state.samples, linked, name }, updatedAt: record.base, outdated: false };
}

/**
 * What reopening a sampling shows (CA09): read from the server once nothing of it is in flight, as
 * the page that asked for it may be older (router cache).
 */
export async function reloadSampling(registry: QueueRegistry, id: string, load: LoadSampling): Promise<Reloaded> {
  await whenIdle(registry, id);
  const loaded = await load(id).catch(() => ({ ok: false, reason: "unavailable" }) as const);
  if (loaded.ok) return choose(registry, loaded.data);
  if (loaded.reason === "notFound") forgetSampling(registry, id);
  return { kind: "unavailable" };
}
