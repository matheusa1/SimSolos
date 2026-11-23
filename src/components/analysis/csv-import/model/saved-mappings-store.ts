import type { ColumnMapping } from "./mapping-types";
import { sameName, sanitizeSavedMappings, type SavedMapping } from "./saved-mappings";
import { readSavedMappings, writeSavedMappings, type StorageLike } from "./saved-mappings-persistence";

export { SAVED_MAPPINGS_STORAGE_KEY, type StorageLike } from "./saved-mappings-persistence";

export type SaveResult = "saved" | "exists" | "empty-name";

export type SavedMappingsStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => readonly SavedMapping[];
  save: (name: string, mapping: ColumnMapping, options?: { replace?: boolean }) => SaveResult;
  remove: (name: string) => void;
  /** Re-reads storage (e.g. after another tab changed it). */
  reload: () => void;
};

type SavePlan = { result: SaveResult; next?: readonly SavedMapping[] };

function planSave(list: readonly SavedMapping[], name: string, mapping: ColumnMapping, replace: boolean): SavePlan {
  const trimmed = name.trim();
  if (trimmed === "") return { result: "empty-name" };
  const entry: SavedMapping = { name: trimmed, mapping };
  const exists = list.some((saved) => sameName(saved.name, trimmed));
  if (!exists) return { result: "saved", next: [...list, entry] };
  if (!replace) return { result: "exists" };
  return { result: "saved", next: list.map((saved) => (sameName(saved.name, trimmed) ? entry : saved)) };
}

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
    const next = list.filter((saved) => !sameName(saved.name, name));
    if (next.length !== list.length) commit(next);
  };
  return { ...holder, save, remove };
}
