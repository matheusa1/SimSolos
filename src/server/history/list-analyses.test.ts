import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { analysis } from "@/server/db/schema";
import { insertAnalysis, insertProperty, insertUser } from "@/server/db/testing/fixtures";
import { deleteProperty } from "@/server/properties/properties-repository";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { HISTORY_PAGE_SIZE, listAnalyses } from "./list-analyses";
import { saveAnalysis } from "./save-analysis";
import { entryWithPhosphorus, historyEntry } from "./testing/fixtures";

const minutesAfterNoon = (minutes: number) => new Date(Date.UTC(2026, 10, 30, 12, minutes));

describe("listAnalyses", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  /** Saves `count` analyses interpreted one minute apart; the last one is the most recent. */
  async function userWithAnalyses(count: number): Promise<{ userId: string; ids: string[] }> {
    const userId = await insertUser(db());
    const ids: string[] = [];
    for (let index = 0; index < count; index += 1) {
      const { id } = await saveAnalysis(db(), userId, entryWithPhosphorus(index + 1));
      await db().update(analysis).set({ lastInterpretedAt: minutesAfterNoon(index) }).where(eq(analysis.id, id));
      ids.push(id);
    }
    return { userId, ids };
  }

  it("CA13: lists only the user's analyses, most recently interpreted first, with a summary", async () => {
    const { userId, ids } = await userWithAnalyses(2);
    await saveAnalysis(db(), await insertUser(db()), historyEntry());
    const page = await listAnalyses(db(), userId, 1);
    expect(page.items.map((item) => item.id)).toEqual([ids[1], ids[0]]);
    expect(page.items[0]).toEqual({
      id: ids[1],
      name: null,
      sampleLabel: "Amostra 1",
      propertyName: null,
      lastInterpretedAt: minutesAfterNoon(1),
      summary: { clayPercent: 35, phosphorus: 2, potassium: 0.15, potassiumUnit: "cmolc/dm3", phCaCl2: 4.8, carbon: 20 },
    });
  });

  it("CA13: breaks ties of the same interpretation time by id, the same way every time", async () => {
    const { userId, ids } = await userWithAnalyses(3);
    await db().update(analysis).set({ lastInterpretedAt: minutesAfterNoon(0) }).where(eq(analysis.userId, userId));
    const page = await listAnalyses(db(), userId, 1);
    expect(page.items.map((item) => item.id)).toEqual([...ids].sort());
  });

  it(`CA13: pages the list ${HISTORY_PAGE_SIZE} at a time`, async () => {
    const { userId, ids } = await userWithAnalyses(HISTORY_PAGE_SIZE + 2);
    const [first, second] = [await listAnalyses(db(), userId, 1), await listAnalyses(db(), userId, 2)];
    expect([first.page, first.totalPages, first.items.length]).toEqual([1, 2, HISTORY_PAGE_SIZE]);
    expect(second.items.map((item) => item.id)).toEqual([ids[1], ids[0]]);
  });

  it.each([
    [0, 1],
    [-3, 1],
    [Number.NaN, 1],
    [1.5, 1],
    [99, 2],
  ])("clamps page %s to page %s", async (requested, expected) => {
    const { userId } = await userWithAnalyses(HISTORY_PAGE_SIZE + 1);
    expect((await listAnalyses(db(), userId, requested)).page).toBe(expected);
  });

  it("CA13: answers an empty history with a single empty page", async () => {
    expect(await listAnalyses(db(), await insertUser(db()), 3)).toEqual({ items: [], page: 1, totalPages: 1 });
  });

  it("CA14: listing does not change the analyses", async () => {
    const { userId } = await userWithAnalyses(1);
    const before = await db().select().from(analysis).where(eq(analysis.userId, userId));
    await listAnalyses(db(), userId, 1);
    expect(await db().select().from(analysis).where(eq(analysis.userId, userId))).toEqual(before);
  });

  it("CA16: shows the current name of the linked property", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId, { name: "Sítio Boa Vista" });
    await saveAnalysis(db(), userId, { ...historyEntry(), propertyId });
    await saveAnalysis(db(), userId, entryWithPhosphorus(9));
    const names = (await listAnalyses(db(), userId, 1)).items.map((item) => item.propertyName);
    expect(names.sort()).toEqual(["Sítio Boa Vista", null]);
  });

  it("CA16: keeps the analysis without a property name once the property is deleted", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    const { id } = await saveAnalysis(db(), userId, { ...historyEntry(), propertyId });
    await deleteProperty(db(), userId, propertyId);
    const page = await listAnalyses(db(), userId, 1);
    expect(page.items.map((item) => [item.id, item.propertyName])).toEqual([[id, null]]);
  });

  it("CA11: never shows the name of a property that belongs to another account", async () => {
    const userId = await insertUser(db());
    const otherId = await insertUser(db());
    const { id: foreignPropertyId } = await insertProperty(db(), otherId, { name: "Fazenda Alheia" });
    const { id } = await insertAnalysis(db(), userId, { propertyId: foreignPropertyId });
    const page = await listAnalyses(db(), userId, 1);
    expect(page.items.map((item) => [item.id, item.propertyName])).toEqual([[id, null]]);
  });
});
