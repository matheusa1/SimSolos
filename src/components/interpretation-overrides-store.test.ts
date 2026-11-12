import { describe, expect, it, vi } from "vitest";
import {
  OVERRIDES_STORAGE_KEY,
  createOverridesStore,
  type StorageLike,
} from "./interpretation-overrides/store";

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

const throwingStorage: StorageLike = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
  removeItem: () => {
    throw new Error("blocked");
  },
};

const PH = [4.5, 5, 5.5, 6];

describe("createOverridesStore", () => {
  it("should start empty without stored data", () => {
    expect(createOverridesStore(() => memoryStorage()).getSnapshot()).toEqual({});
  });

  it("should save a rule and persist it under the versioned key", () => {
    const storage = memoryStorage();
    const store = createOverridesStore(() => storage);
    store.saveRule("ph-cacl2", PH);
    expect(store.getSnapshot()).toEqual({ "ph-cacl2": PH });
    expect(JSON.parse(storage.data[OVERRIDES_STORAGE_KEY] ?? "null")).toEqual({ "ph-cacl2": PH });
    expect(createOverridesStore(() => storage).getSnapshot()).toEqual({ "ph-cacl2": PH });
  });

  it("should restore one rule and remove the key when nothing is left", () => {
    const storage = memoryStorage();
    const store = createOverridesStore(() => storage);
    store.saveRule("ph-cacl2", PH);
    store.saveRule("potassium", [0.08, 0.12, 0.21, 0.45]);
    store.restoreRule("ph-cacl2");
    expect(store.getSnapshot()).toEqual({ potassium: [0.08, 0.12, 0.21, 0.45] });
    store.restoreRule("potassium");
    expect(storage.data).toEqual({});
  });

  it("should restore every rule at once", () => {
    const storage = memoryStorage();
    const store = createOverridesStore(() => storage);
    store.saveRule("ph-cacl2", PH);
    store.restoreAll();
    expect(store.getSnapshot()).toEqual({});
    expect(storage.data).toEqual({});
  });

  it("should treat saving the default bounds as restoring", () => {
    const store = createOverridesStore(() => memoryStorage());
    store.saveRule("ph-cacl2", PH);
    store.saveRule("ph-cacl2", [4.3, 5, 5.5, 6]);
    expect(store.getSnapshot()).toEqual({});
  });

  it("should ignore corrupted or invalid stored data", () => {
    expect(createOverridesStore(() => memoryStorage({ [OVERRIDES_STORAGE_KEY]: "{{{" })).getSnapshot()).toEqual({});
    const mixed = JSON.stringify({ "ph-cacl2": PH, potassium: [1, 2] });
    expect(createOverridesStore(() => memoryStorage({ [OVERRIDES_STORAGE_KEY]: mixed })).getSnapshot()).toEqual({
      "ph-cacl2": PH,
    });
  });

  it("should keep working in memory when storage is unavailable", () => {
    for (const storage of [null, throwingStorage]) {
      const store = createOverridesStore(() => storage);
      expect(store.getSnapshot()).toEqual({});
      store.saveRule("ph-cacl2", PH);
      expect(store.getSnapshot()).toEqual({ "ph-cacl2": PH });
    }
  });

  it("should return the same snapshot until something changes", () => {
    const store = createOverridesStore(() => memoryStorage());
    const first = store.getSnapshot();
    expect(store.getSnapshot()).toBe(first);
    store.saveRule("ph-cacl2", PH);
    expect(store.getSnapshot()).not.toBe(first);
  });

  it("should notify subscribers on change and stop after unsubscribing", () => {
    const store = createOverridesStore(() => memoryStorage());
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.saveRule("ph-cacl2", PH);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    store.restoreAll();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
