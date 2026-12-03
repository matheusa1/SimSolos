import type { AccountResult } from "@/server/account";
import type { SamplingEntry, SamplingPlacement } from "@/server/sampling/types";

export type SamplingSyncFailure = "save" | "update";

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
    report(deps, result.ok, "update");
    send(queue, deps);
  });
}

/** Importing always creates: the previous id is dropped and a late result of an older save is ignored. */
function start(queue: Queue, deps: SamplingSyncDeps, entry: SamplingEntry): void {
  renew(queue, null, true);
  const { generation } = queue;
  void settle(deps.save(entry)).then((result) => {
    if (generation !== queue.generation) return;
    Object.assign(queue, {
      saving: false,
      id: result.ok ? result.data.id : null,
    });
    report(deps, result.ok, "save");
    send(queue, deps);
  });
}

/** Without an id the placement just waits; start, adopt and reset drop it. */
function push(queue: Queue, deps: SamplingSyncDeps, placement: SamplingPlacement): void {
  queue.pending = placement;
  send(queue, deps);
}

/**
 * Keeps the screen's sampling saved: one save per import, then link and position rewrites on its id.
 * Rewrites never overlap; those asked meanwhile collapse into the latest one. Without a sampling
 * (none yet, failed save or discarded) pushes are ignored.
 */
export function createSamplingSync(deps: SamplingSyncDeps) {
  const queue: Queue = {
    generation: 0,
    id: null,
    saving: false,
    updating: false,
    pending: null,
  };
  return {
    start: (entry: SamplingEntry) => start(queue, deps, entry),
    /** A restored sampling: later pushes rewrite it instead of creating another (CA06). */
    adopt: (id: string) => renew(queue, id, false),
    push: (placement: SamplingPlacement) => push(queue, deps, placement),
    reset: () => renew(queue, null, false),
    currentId: () => queue.id,
  };
}

export type SamplingSync = ReturnType<typeof createSamplingSync>;
