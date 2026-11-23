import { describe, expect, it, vi } from "vitest";
import type { ColumnMapping } from "./mapping-types";
import { SAVED_MAPPINGS_STORAGE_KEY, createSavedMappingsStore } from "./saved-mappings-store";
import { sanitizeSavedMappings } from "./saved-mappings";
import type { StorageLike } from "./saved-mappings-persistence";

function memoryStorage(initial?: string): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(SAVED_MAPPINGS_STORAGE_KEY, initial);
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

const mapping: ColumnMapping = {
  delimiter: ";",
  columns: { clayPercent: { header: "Argila", unit: "g/kg" }, phosphorus: { header: "P", unit: "mg/dm3" } },
};
const other: ColumnMapping = { delimiter: ",", columns: {} };

describe("sanitizeSavedMappings", () => {
  it("drops invalid entries and duplicated names", () => {
    const raw = [
      { name: "ok", mapping },
      { name: "OK", mapping: other },
      { name: "", mapping },
      { name: 3, mapping },
      { name: "bad-element", mapping: { delimiter: ",", columns: { foo: { header: "a", unit: "none" } } } },
      { name: "bad-unit", mapping: { delimiter: ",", columns: { phosphorus: { header: "a", unit: "g/kg" } } } },
      { name: "bad-header", mapping: { delimiter: ",", columns: { phosphorus: { header: 1, unit: "mg/dm3" } } } },
      { name: "bad-delimiter", mapping: { delimiter: "\t", columns: {} } },
      null,
    ];
    expect(sanitizeSavedMappings(raw)).toEqual([{ name: "ok", mapping }]);
  });

  it("returns an empty list for unexpected formats", () => {
    expect(sanitizeSavedMappings({ a: 1 })).toEqual([]);
    expect(sanitizeSavedMappings(null)).toEqual([]);
  });
});

describe("createSavedMappingsStore", () => {
  it("CA12: saves and reads back a mapping (round-trip through storage)", () => {
    const storage = memoryStorage();
    const store = createSavedMappingsStore(() => storage);
    expect(store.save("Lab A", mapping)).toBe("saved");
    const fresh = createSavedMappingsStore(() => storage);
    expect(fresh.getSnapshot()).toEqual([{ name: "Lab A", mapping }]);
  });

  it("CA12: rejects empty or blank names without writing", () => {
    const storage = memoryStorage();
    const store = createSavedMappingsStore(() => storage);
    expect(store.save("   ", mapping)).toBe("empty-name");
    expect(store.getSnapshot()).toEqual([]);
    expect(storage.data.size).toBe(0);
  });

  it("CA12: reports an existing name (trim, case-insensitive) without changing it", () => {
    const store = createSavedMappingsStore(() => memoryStorage());
    store.save("Laboratório X", mapping);
    expect(store.save("  laboratório x ", other)).toBe("exists");
    expect(store.getSnapshot()).toEqual([{ name: "Laboratório X", mapping }]);
  });

  it("CA12: replaces an existing mapping keeping its position", () => {
    const store = createSavedMappingsStore(() => memoryStorage());
    store.save("A", mapping);
    store.save("Laboratório X", mapping);
    store.save("C", mapping);
    expect(store.save("laboratório x", other, { replace: true })).toBe("saved");
    expect(store.getSnapshot().map((s) => s.name)).toEqual(["A", "laboratório x", "C"]);
    expect(store.getSnapshot()[1]?.mapping).toEqual(other);
  });

  it("CA14: removes a mapping", () => {
    const storage = memoryStorage();
    const store = createSavedMappingsStore(() => storage);
    store.save("A", mapping);
    store.save("B", other);
    store.remove("a");
    expect(store.getSnapshot().map((s) => s.name)).toEqual(["B"]);
    expect(createSavedMappingsStore(() => storage).getSnapshot().map((s) => s.name)).toEqual(["B"]);
  });

  it("CA14: corrupted storage reads as no saved mapping", () => {
    expect(createSavedMappingsStore(() => memoryStorage("{{")).getSnapshot()).toEqual([]);
    expect(createSavedMappingsStore(() => memoryStorage('{"a":1}')).getSnapshot()).toEqual([]);
  });

  it("CA14: unavailable storage (null or throwing) keeps working in memory", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    const throwing: StorageLike = { getItem: blocked, setItem: blocked, removeItem: blocked };
    for (const getStorage of [() => null, () => throwing]) {
      const store = createSavedMappingsStore(getStorage);
      expect(store.getSnapshot()).toEqual([]);
      expect(store.save("A", mapping)).toBe("saved");
      expect(store.getSnapshot()).toHaveLength(1);
    }
  });

  it("keeps the snapshot stable until a change and notifies listeners", () => {
    const store = createSavedMappingsStore(() => memoryStorage());
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    expect(store.getSnapshot()).toBe(store.getSnapshot());
    const before = store.getSnapshot();
    store.save("A", mapping);
    expect(store.getSnapshot()).not.toBe(before);
    expect(listener).toHaveBeenCalledTimes(1);
    store.remove("A");
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    store.save("B", mapping);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("reload re-reads storage and notifies", () => {
    const storage = memoryStorage();
    const store = createSavedMappingsStore(() => storage);
    const listener = vi.fn();
    store.subscribe(listener);
    store.getSnapshot();
    storage.data.set(SAVED_MAPPINGS_STORAGE_KEY, JSON.stringify([{ name: "Z", mapping: other }]));
    store.reload();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot()).toEqual([{ name: "Z", mapping: other }]);
  });
});
