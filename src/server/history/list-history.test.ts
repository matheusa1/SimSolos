import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sampling, samplingSample } from "@/server/db/schema";
import { insertAnalysis, insertProperty, insertSampling, insertUser, samplingSampleValues } from "@/server/db/testing/fixtures";
import { deleteProperty } from "@/server/properties/properties-repository";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { HISTORY_PAGE_SIZE, listAnalyses } from "./list-analyses";
import { listHistory } from "./list-history";
import { locationPoint } from "./location";
import { saveAnalysis } from "./save-analysis";
import { historyEntry } from "./testing/fixtures";

const minutesAfterNoon = (minutes: number) => new Date(Date.UTC(2026, 10, 30, 12, minutes));

describe("listHistory", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  async function analysisAt(userId: string, minute: number): Promise<string> {
    return (await insertAnalysis(db(), userId, { lastInterpretedAt: minutesAfterNoon(minute) })).id;
  }

  async function samplingAt(userId: string, minute: number, propertyId: string | null = null): Promise<string> {
    const { id } = await insertSampling(db(), userId, propertyId);
    await db().update(sampling).set({ updatedAt: minutesAfterNoon(minute) }).where(eq(sampling.id, id));
    return id;
  }

  it(`CA04: mixes analyses and samplings, most recent first, ${HISTORY_PAGE_SIZE} per page`, async () => {
    const userId = await insertUser(db());
    const analyses: string[] = [];
    for (let minute = 0; minute < 12; minute += 1) analyses.push(await analysisAt(userId, minute * 2));
    const samplings = [await samplingAt(userId, 1), await samplingAt(userId, 5), await samplingAt(userId, 30)];
    const second = await listHistory(db(), userId, 2);
    expect([second.page, second.totalPages]).toEqual([2, 2]);
    expect(second.items.map((item) => [item.kind, item.id])).toEqual([
      ["sampling", samplings[1]],
      ["analysis", analyses[2]],
      ["analysis", analyses[1]],
      ["sampling", samplings[0]],
      ["analysis", analyses[0]],
    ]);
  });

  it("CA04: lists only analyses exactly as the current history does", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId, { name: "Sítio Boa Vista" });
    await saveAnalysis(db(), userId, { ...historyEntry(), propertyId });
    for (let minute = 0; minute < HISTORY_PAGE_SIZE + 1; minute += 1) await analysisAt(userId, minute);
    for (const page of [1, 2]) {
      const expected = await listAnalyses(db(), userId, page);
      const items = expected.items.map((item) => ({ kind: "analysis", ...item }));
      expect(await listHistory(db(), userId, page)).toEqual({ ...expected, items });
    }
  });

  it("CA04: lists only samplings by name (CA08), most recently changed first", async () => {
    const userId = await insertUser(db());
    const [older, newer] = [await samplingAt(userId, 1), await samplingAt(userId, 2)];
    const page = await listHistory(db(), userId, 1);
    expect([page.page, page.totalPages]).toEqual([1, 1]);
    expect(page.items).toEqual([
      { kind: "sampling", id: newer, name: "Samples", propertyName: null, sampleCount: 0, placedCount: 0, updatedAt: minutesAfterNoon(2) },
      expect.objectContaining({ kind: "sampling", id: older }),
    ]);
  });

  it("CA08: never lists analyses or samplings of another account", async () => {
    const userId = await insertUser(db());
    const otherId = await insertUser(db());
    await Promise.all([analysisAt(otherId, 1), samplingAt(otherId, 2)]);
    expect(await listHistory(db(), userId, 1)).toEqual({ items: [], page: 1, totalPages: 1 });
    const own = await samplingAt(userId, 0);
    expect((await listHistory(db(), userId, 1)).items.map((item) => item.id)).toEqual([own]);
  });

  it.each([
    [0, 1],
    [Number.NaN, 1],
    [99, 2],
  ])("CA04: clamps page %s to page %s counting both kinds", async (requested, expected) => {
    const userId = await insertUser(db());
    for (let minute = 0; minute < HISTORY_PAGE_SIZE; minute += 1) await analysisAt(userId, minute);
    await samplingAt(userId, 0);
    const page = await listHistory(db(), userId, requested);
    expect([page.page, page.totalPages]).toEqual([expected, 2]);
  });

  it("CA04: breaks ties of the same instant by id, across kinds", async () => {
    const userId = await insertUser(db());
    const ids = [await analysisAt(userId, 0), await samplingAt(userId, 0), await analysisAt(userId, 0), await samplingAt(userId, 0)];
    const page = await listHistory(db(), userId, 1);
    expect(page.items.map((item) => item.id)).toEqual([...ids].sort());
  });

  it("CA04: shows the current name of the linked property of the same owner", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId, { name: "Sítio Boa Vista" });
    const { id: foreignId } = await insertProperty(db(), await insertUser(db()), { name: "Fazenda Alheia" });
    const [own, none, foreign] = [await samplingAt(userId, 3, propertyId), await samplingAt(userId, 2), await samplingAt(userId, 1, foreignId)];
    const page = await listHistory(db(), userId, 1);
    expect(page.items.map((item) => [item.id, item.propertyName])).toEqual([
      [own, "Sítio Boa Vista"],
      [none, null],
      [foreign, null],
    ]);
  });

  it("CA07: keeps the sampling without a property name once the property is deleted", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    const id = await samplingAt(userId, 0, propertyId);
    await deleteProperty(db(), userId, propertyId);
    expect((await listHistory(db(), userId, 1)).items.map((item) => [item.id, item.propertyName])).toEqual([[id, null]]);
  });

  /** A sampling linked to a new property of the user, with one unplaced and two placed samples. */
  async function placedSampling(userId: string) {
    const { id: propertyId } = await insertProperty(db(), userId);
    const id = await samplingAt(userId, 2, propertyId);
    const placed = { location: locationPoint({ lng: 0.001, lat: 0.001 }) };
    await db()
      .insert(samplingSample)
      .values([samplingSampleValues(id, 0), { ...samplingSampleValues(id, 1), ...placed }, { ...samplingSampleValues(id, 2), ...placed }]);
    return { id, propertyId };
  }

  const countsOf = async (userId: string) =>
    (await listHistory(db(), userId, 1)).items.map((item) => item.kind === "sampling" && [item.id, item.sampleCount, item.placedCount]);

  it("CA04: counts the samples and the placed ones of each sampling", async () => {
    const userId = await insertUser(db());
    const { id: full } = await placedSampling(userId);
    const empty = await samplingAt(userId, 1);
    expect(await countsOf(userId)).toEqual([
      [full, 3, 2],
      [empty, 0, 0],
    ]);
  });

  it("CA07: counts no placed samples once the linked property is deleted, keeping the samples", async () => {
    const userId = await insertUser(db());
    const { id, propertyId } = await placedSampling(userId);
    await deleteProperty(db(), userId, propertyId);
    expect(await countsOf(userId)).toEqual([[id, 3, 0]]);
  });
});
