import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { analysis, analysisCorrection, analysisRuleBound } from "@/server/db/schema";
import { insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { deleteAnalysis } from "./delete-analysis";
import { renameAnalysis } from "./rename-analysis";
import { saveAnalysis } from "./save-analysis";
import { historyEntry } from "./testing/fixtures";

describe("renameAnalysis and deleteAnalysis", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;
  const rowOf = async (id: string) => (await db().select().from(analysis).where(eq(analysis.id, id)))[0];

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  async function savedAnalysis() {
    const userId = await insertUser(db());
    const { id } = await saveAnalysis(db(), userId, historyEntry());
    return { userId, id };
  }

  it("CA16: changes only the name, keeping the data and the order", async () => {
    const { userId, id } = await savedAnalysis();
    const before = await rowOf(id);
    expect(await renameAnalysis(db(), userId, id, "Talhão norte")).toBe(true);
    expect(await rowOf(id)).toEqual({ ...before, name: "Talhão norte" });
  });

  it.each([null, "", "   "])("CA16: removes the name when given %j", async (name) => {
    const { userId, id } = await savedAnalysis();
    await renameAnalysis(db(), userId, id, "Talhão norte");
    expect(await renameAnalysis(db(), userId, id, name)).toBe(true);
    expect((await rowOf(id))?.name).toBeNull();
  });

  it("CA16: trims the name and rejects one that is too long", async () => {
    const { userId, id } = await savedAnalysis();
    await renameAnalysis(db(), userId, id, "  Talhão sul ");
    expect((await rowOf(id))?.name).toBe("Talhão sul");
    await expect(renameAnalysis(db(), userId, id, "a".repeat(101))).rejects.toThrow(RangeError);
    expect((await rowOf(id))?.name).toBe("Talhão sul");
  });

  it("CA17: removes the analysis with its correction and bounds", async () => {
    const { userId, id } = await savedAnalysis();
    expect(await deleteAnalysis(db(), userId, id)).toBe(true);
    expect(await rowOf(id)).toBeUndefined();
    expect(await db().select().from(analysisCorrection).where(eq(analysisCorrection.analysisId, id))).toEqual([]);
    expect(await db().select().from(analysisRuleBound).where(eq(analysisRuleBound.analysisId, id))).toEqual([]);
  });

  it("CA18: does not touch another user's analysis", async () => {
    const { id } = await savedAnalysis();
    const before = await rowOf(id);
    const intruder = await insertUser(db());
    expect(await renameAnalysis(db(), intruder, id, "invasão")).toBe(false);
    expect(await deleteAnalysis(db(), intruder, id)).toBe(false);
    expect(await rowOf(id)).toEqual(before);
  });

  it.each([crypto.randomUUID(), "not-a-uuid"])("CA18: answers not found for the id %s", async (id) => {
    const userId = await insertUser(db());
    expect(await renameAnalysis(db(), userId, id, "x")).toBe(false);
    expect(await deleteAnalysis(db(), userId, id)).toBe(false);
  });
});
