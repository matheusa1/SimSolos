import { describe, expect, it } from "vitest";
import { createImportMemory, IMPORT_MEMORY_STORAGE_KEY } from "./import-memory";
import { memoryStorage, NO_KEYS } from "./testing/fixtures";

const blocked = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
  removeItem: () => undefined,
};

describe("createImportMemory", () => {
  it("knows nothing about an account never asked", () => {
    expect(createImportMemory(() => memoryStorage()).read("u1")).toEqual({ declined: false, known: NO_KEYS });
  });

  it("CA21: keeps a refusal in this browser, per account, across page loads", () => {
    const storage = memoryStorage();
    createImportMemory(() => storage).decline("u1");
    const reloaded = createImportMemory(() => storage);
    expect(reloaded.read("u1").declined).toBe(true);
    expect(reloaded.read("u2").declined).toBe(false);
  });

  it("accumulates the known items of each account without repeating them", () => {
    const storage = memoryStorage();
    const memory = createImportMemory(() => storage);
    memory.remember("u1", { templates: ["lab"], rules: [] });
    memory.remember("u1", { templates: ["lab", "other"], rules: ["calcium"] });
    expect(createImportMemory(() => storage).read("u1").known).toEqual({ templates: ["lab", "other"], rules: ["calcium"] });
    expect(memory.read("u2").known).toEqual(NO_KEYS);
  });

  it("writes nothing when there is nothing new to remember", () => {
    const storage = memoryStorage();
    createImportMemory(() => storage).remember("u1", NO_KEYS);
    expect(storage.data.size).toBe(0);
  });

  it.each(["not json", "[1]", "null", '{"u1":7}', '{"u1":{"declined":"yes","templates":[1],"rules":"x"}}'])(
    "reads corrupted content %s as nothing known",
    (content) => {
      const storage = memoryStorage();
      storage.data.set(IMPORT_MEMORY_STORAGE_KEY, content);
      expect(createImportMemory(() => storage).read("u1")).toEqual({ declined: false, known: NO_KEYS });
    },
  );

  it.each([["throwing", () => blocked], ["absent", () => null]])(
    "with %s storage keeps the answers for this page only, without failing",
    (_case, getStorage) => {
      const memory = createImportMemory(getStorage);
      memory.remember("u1", { templates: ["lab"], rules: [] });
      memory.decline("u1");
      expect(memory.read("u1")).toEqual({ declined: true, known: { templates: ["lab"], rules: [] } });
    },
  );
});
