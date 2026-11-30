import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ColumnMapping } from "@/components/analysis/csv-import/model/mapping-types";
import { insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { importMissingTemplates, listTemplates, removeTemplate, saveTemplate } from "./templates-repository";

const labA: ColumnMapping = {
  delimiter: ";",
  columns: { clayPercent: { header: "Argila", unit: "percent" }, potassium: { header: "K", unit: "mg/dm3" } },
};
const labB: ColumnMapping = { delimiter: ",", columns: { phosphorus: { header: "P", unit: "mg/dm3" } } };

describe("templates repository", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;
  const save = (userId: string, name: string, mapping = labA, replace = false) =>
    saveTemplate(db(), userId, { name, mapping, replace });

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  it("CA19: saves a template with a trimmed name and lists it back", async () => {
    const userId = await insertUser(db());
    expect(await save(userId, "  Lab A  ")).toBe("saved");
    expect(await listTemplates(db(), userId)).toEqual([{ name: "Lab A", mapping: labA }]);
  });

  it("CA19: lists templates in creation order", async () => {
    const userId = await insertUser(db());
    for (const name of ["Zeta", "Alpha", "Mid"]) await save(userId, name);
    expect((await listTemplates(db(), userId)).map((saved) => saved.name)).toEqual(["Zeta", "Alpha", "Mid"]);
  });

  it("CA19: answers empty-name for a blank name and stores nothing", async () => {
    const userId = await insertUser(db());
    expect(await save(userId, "   ")).toBe("empty-name");
    expect(await listTemplates(db(), userId)).toEqual([]);
  });

  it("CA19: answers exists for the same name in another letter case, keeping the original", async () => {
    const userId = await insertUser(db());
    await save(userId, "Lab A");
    expect(await save(userId, " lab a ", labB)).toBe("exists");
    expect(await listTemplates(db(), userId)).toEqual([{ name: "Lab A", mapping: labA }]);
  });

  it("CA19: replaces an existing template in place when asked to", async () => {
    const userId = await insertUser(db());
    for (const name of ["First", "Lab A", "Last"]) await save(userId, name);
    expect(await save(userId, "LAB A", labB, true)).toBe("saved");
    expect(await listTemplates(db(), userId)).toEqual([
      { name: "First", mapping: labA },
      { name: "LAB A", mapping: labB },
      { name: "Last", mapping: labA },
    ]);
  });

  it("CA19: keeps one template when two saves of the same name race", async () => {
    const userId = await insertUser(db());
    const results = await Promise.all([save(userId, "Lab"), save(userId, "LAB", labB)]);
    expect(results.sort()).toEqual(["exists", "saved"]);
    expect(await listTemplates(db(), userId)).toHaveLength(1);
  });

  it("CA19: removes a template by name, ignoring case and spaces", async () => {
    const userId = await insertUser(db());
    await save(userId, "Lab A");
    await save(userId, "Lab B", labB);
    await removeTemplate(db(), userId, " LAB a ");
    expect(await listTemplates(db(), userId)).toEqual([{ name: "Lab B", mapping: labB }]);
  });

  it("CA18: never lists, replaces or removes another user's templates", async () => {
    const owner = await insertUser(db());
    const intruder = await insertUser(db());
    await save(owner, "Lab A");
    expect(await listTemplates(db(), intruder)).toEqual([]);
    expect(await save(intruder, "Lab A", labB, true)).toBe("saved");
    await removeTemplate(db(), intruder, "Lab A");
    expect(await listTemplates(db(), owner)).toEqual([{ name: "Lab A", mapping: labA }]);
  });

  it("CA21: imports only names missing from the account, keeping the account version", async () => {
    const userId = await insertUser(db());
    await save(userId, "Lab A");
    const added = await importMissingTemplates(db(), userId, [
      { name: "lab a", mapping: labB },
      { name: " Lab B ", mapping: labB },
      { name: "Broken", mapping: { delimiter: "|", columns: {} } },
    ]);
    expect(added).toBe(1);
    expect(await listTemplates(db(), userId)).toEqual([
      { name: "Lab A", mapping: labA },
      { name: "Lab B", mapping: labB },
    ]);
  });

  it("CA21: keeps the browser order of imported templates", async () => {
    const userId = await insertUser(db());
    const names = ["Zeta", "Alpha", "Mid", "Beta"];
    await importMissingTemplates(db(), userId, names.map((name) => ({ name, mapping: labA })));
    expect((await listTemplates(db(), userId)).map((saved) => saved.name)).toEqual(names);
  });

  it("CA21: is idempotent", async () => {
    const userId = await insertUser(db());
    const mappings = [{ name: "Lab A", mapping: labA }];
    expect(await importMissingTemplates(db(), userId, mappings)).toBe(1);
    expect(await importMissingTemplates(db(), userId, mappings)).toBe(0);
    expect(await listTemplates(db(), userId)).toHaveLength(1);
  });

  it("CA21: adds nothing for an empty import", async () => {
    const userId = await insertUser(db());
    expect(await importMissingTemplates(db(), userId, [])).toBe(0);
  });
});
