import type { SamplingDocument, SamplingEntry, SamplingWriteResult } from "@/server/sampling/types";

export type SamplingSyncFailure = "save" | "update" | "too-large" | "not-found" | "property";

export type SamplingSyncDeps = {
  save: (entry: SamplingEntry) => Promise<SamplingWriteResult<{ id: string }>>;
  update: (id: string, document: SamplingDocument) => Promise<SamplingWriteResult<unknown>>;
  onFailure: (kind: SamplingSyncFailure) => void;
  /** The latest save or rewrite went through, so an earlier failure no longer holds. */
  onSuccess: () => void;
};

export type Queue = {
  /** Bumped by start/adopt/reset: a result from an older generation is ignored. */
  generation: number;
  id: string | null;
  saving: boolean;
  updating: boolean;
  pending: SamplingDocument | null;
  /** A sampling whose save failed or is held, kept to be sent later. */
  unsaved: SamplingEntry | null;
  /** `unsaved` was never sent: it waits for the account to be known. */
  held: boolean;
  /** A rewrite that failed with nothing newer to replace it, kept for a retry. */
  unsent: SamplingDocument | null;
  /** A new sampling too large to be created, waiting for a change that makes it fit. */
  oversized: SamplingEntry | null;
  /** The link refused on creation: changing it sends the sampling again. */
  refusedProperty: string | null;
  /** The saved sampling no longer exists: nothing else is sent for it (CA11). */
  gone: boolean;
};

export function renew(queue: Queue, id: string | null, saving: boolean) {
  Object.assign(queue, {
    generation: queue.generation + 1,
    id,
    saving,
    updating: false,
    pending: null,
    unsaved: null,
    held: false,
    unsent: null,
    oversized: null,
    gone: false,
    refusedProperty: null,
  });
}
