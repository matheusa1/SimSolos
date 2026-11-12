import { interpretationRules, sanitizeOverrides, type InterpretationOverrides } from "@/reference-data";
import { readOverrides, writeOverrides, type StorageLike } from "./persistence";

export { OVERRIDES_STORAGE_KEY, type StorageLike } from "./persistence";

export type OverridesStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => InterpretationOverrides;
  saveRule: (ruleId: string, bounds: readonly number[]) => void;
  restoreRule: (ruleId: string) => void;
  restoreAll: () => void;
  /** Re-reads storage (e.g. after another tab changed it). */
  reload: () => void;
};

function withoutRule(overrides: InterpretationOverrides, ruleId: string): InterpretationOverrides {
  return Object.fromEntries(Object.entries(overrides).filter(([id]) => id !== ruleId));
}

/** External store over browser storage; snapshots are immutable and stable until a change. */
export function createOverridesStore(getStorage: () => StorageLike | null): OverridesStore {
  const listeners = new Set<() => void>();
  let snapshot: InterpretationOverrides | null = null;

  const current = () => (snapshot ??= readOverrides(getStorage()));
  const commit = (next: InterpretationOverrides) => {
    snapshot = sanitizeOverrides(interpretationRules, next);
    writeOverrides(getStorage(), snapshot);
    listeners.forEach((listener) => listener());
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: current,
    saveRule: (ruleId, bounds) => commit({ ...current(), [ruleId]: [...bounds] }),
    restoreRule: (ruleId) => commit(withoutRule(current(), ruleId)),
    restoreAll: () => commit({}),
    reload: () => {
      snapshot = null;
      listeners.forEach((listener) => listener());
    },
  };
}
