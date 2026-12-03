import type { AccountResult } from "@/server/account";
import type { SamplingEntry, SamplingPlacement } from "@/server/sampling/types";

export type SamplingSyncFailure = "save" | "update" | "too-large";

/** Kept under the Server Action body limit (4 MB in next.config.ts), leaving room for the request framing. */
export const MAX_SAVE_BYTES = 4_000_000;

export type SamplingSyncDeps = {
  save: (entry: SamplingEntry) => Promise<AccountResult<{ id: string }>>;
  update: (id: string, placement: SamplingPlacement) => Promise<AccountResult<void>>;
  onFailure: (kind: SamplingSyncFailure) => void;
  /** The latest save or rewrite went through, so an earlier failure no longer holds. */
  onSuccess: () => void;
};

type Queue = {
  /** Bumped by start/adopt/reset: a result from an older generation is ignored. */
  generation: number;
  id: string | null;
  saving: boolean;
  updating: boolean;
  pending: SamplingPlacement | null;
  /** A sampling whose save failed, kept for a retry. */
  unsaved: SamplingEntry | null;
  /** A rewrite that failed with nothing newer to replace it, kept for a retry. */
  unsent: SamplingPlacement | null;
};

const asFailure = () => ({ ok: false }) as const;

function report(deps: SamplingSyncDeps, ok: boolean, kind: SamplingSyncFailure): void {
  if (ok) deps.onSuccess();
  else deps.onFailure(kind);
}

/** Settles to a result even when the call rejects (network down): a rejection is a failure too. */
function settle<T>(call: Promise<AccountResult<T>>): Promise<AccountResult<T> | { ok: false }> {
  return call.catch(asFailure);
}

function renew(queue: Queue, id: string | null, saving: boolean) {
  Object.assign(queue, {
    generation: queue.generation + 1,
    id,
    saving,
    updating: false,
    pending: null,
    unsaved: null,
    unsent: null,
  });
}

/** Sends the latest pending rewrite once the id is known and nothing else is in flight. */
function send(queue: Queue, deps: SamplingSyncDeps): void {
  const { id, pending, generation } = queue;
  if (queue.saving || queue.updating || !id || !pending) return;
  Object.assign(queue, { updating: true, pending: null });
  void settle(deps.update(id, pending)).then((result) => {
    if (generation !== queue.generation) return;
    queue.updating = false;
    if (!result.ok && !queue.pending) queue.unsent = pending;
    report(deps, result.ok, "update");
    send(queue, deps);
  });
}

function withPlacement(entry: SamplingEntry, { propertyId, locations }: SamplingPlacement): SamplingEntry {
  const samples = entry.samples.map((sample, i) => ({ ...sample, location: locations[i] ?? null }));
  return { ...entry, propertyId, samples };
}

const isTooLarge = (entry: SamplingEntry) => new TextEncoder().encode(JSON.stringify(entry)).length > MAX_SAVE_BYTES;

function save(queue: Queue, deps: SamplingSyncDeps, entry: SamplingEntry): void {
  // Sending it would only be refused, every time: nothing to keep for a retry.
  if (isTooLarge(entry)) return deps.onFailure("too-large");
  queue.saving = true;
  const { generation } = queue;
  void settle(deps.save(entry)).then((result) => {
    if (generation !== queue.generation) return;
    queue.saving = false;
    if (result.ok) queue.id = result.data.id;
    else {
      queue.unsaved = queue.pending ? withPlacement(entry, queue.pending) : entry;
      queue.pending = null;
    }
    report(deps, result.ok, "save");
    send(queue, deps);
  });
}

/** Importing always creates: the previous id is dropped and a late result of an older save is ignored. */
function start(queue: Queue, deps: SamplingSyncDeps, entry: SamplingEntry): void {
  renew(queue, null, false);
  save(queue, deps, entry);
}

/** A newer placement replaces a failed one; without an id it waits for the save or its retry. */
function push(queue: Queue, deps: SamplingSyncDeps, placement: SamplingPlacement): void {
  if (queue.unsaved) {
    queue.unsaved = withPlacement(queue.unsaved, placement);
    return;
  }
  Object.assign(queue, { pending: placement, unsent: null });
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
 * Keeps the screen's sampling saved: one save per import, then link and position rewrites on its id.
 * Rewrites never overlap; those asked meanwhile collapse into the latest one. Without a sampling
 * (none yet or discarded) pushes are ignored. What failed is kept for `retry`.
 */
export function createSamplingSync(deps: SamplingSyncDeps) {
  const queue: Queue = {
    generation: 0,
    id: null,
    saving: false,
    updating: false,
    pending: null,
    unsaved: null,
    unsent: null,
  };
  return {
    start: (entry: SamplingEntry) => start(queue, deps, entry),
    /** A restored sampling: later pushes rewrite it instead of creating another (CA06). */
    adopt: (id: string) => renew(queue, id, false),
    push: (placement: SamplingPlacement) => push(queue, deps, placement),
    retry: () => retry(queue, deps),
    reset: () => renew(queue, null, false),
    currentId: () => queue.id,
  };
}

export type SamplingSync = ReturnType<typeof createSamplingSync>;
