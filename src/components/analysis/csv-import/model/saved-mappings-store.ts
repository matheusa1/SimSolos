import type { ColumnMapping } from "./mapping-types";
import { sanitizeSavedMappings, type SavedMapping } from "./saved-mappings";
import { planSave, withoutMapping, type SaveResult } from "./saved-mappings-plan";
import { readSavedMappings, writeSavedMappings, type StorageLike } from "./saved-mappings-persistence";

export { SAVED_MAPPINGS_STORAGE_KEY, type StorageLike } from "./saved-mappings-persistence";

export type { SaveResult } from "./saved-mappings-plan";

export type SavedMappingsStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => readonly SavedMapping[];
  save: (name: string, mapping: ColumnMapping, options?: { replace?: boolean }) => SaveResult;
  remove: (name: string) => void;
  /** Re-reads storage (e.g. after another tab changed it). */
  reload: () => void;
};

type SnapshotHolder = Pick<SavedMappingsStore, "subscribe" | "getSnapshot" | "reload"> & {
  commit: (next: readonly SavedMapping[]) => void;
};

/** Cached, immutable snapshot over browser storage; stable until a commit or reload. */
function createSnapshotHolder(getStorage: () => StorageLike | null): SnapshotHolder {
  const listeners = new Set<() => void>();
  let snapshot: readonly SavedMapping[] | null = null;
  const notify = () => listeners.forEach((listener) => listener());
  return {
    getSnapshot: () => (snapshot ??= readSavedMappings(getStorage())),
    commit: (next) => {
      snapshot = sanitizeSavedMappings(next);
      writeSavedMappings(getStorage(), snapshot);
      notify();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reload: () => {
      snapshot = null;
      notify();
    },
  };
}

/** External store over browser storage; snapshots are immutable and stable until a change. */
export function createSavedMappingsStore(getStorage: () => StorageLike | null): SavedMappingsStore {
  const { commit, ...holder } = createSnapshotHolder(getStorage);
  const save: SavedMappingsStore["save"] = (name, mapping, options) => {
    const { result, next } = planSave(holder.getSnapshot(), name, mapping, options?.replace === true);
    if (next) commit(next);
    return result;
  };
  const remove = (name: string) => {
    const list = holder.getSnapshot();
    const next = withoutMapping(list, name);
    if (next !== list) commit(next);
  };
  return { ...holder, save, remove };
}
