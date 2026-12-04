import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RULES_VERSION } from "@/reference-data/rules-version";
import { analysis, analysisCorrection, analysisRuleBound } from "@/server/db/schema";
import { AccountError } from "@/server/account/with-account";
import { insertProperty, insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { contentHash } from "./content-hash";
import { saveAnalysis } from "./save-analysis";
import { entryWithPhosphorus, historyEntry } from "./testing/fixtures";

const PAST = new Date("2026-01-01T00:00:00Z");

const linkedTo = (propertyId: string | null) => ({ ...historyEntry(), propertyId });

type Point = { lng: number; lat: number };

/** Entry placed at `location`; the fixture property is the square from (0 0) to (0.009 0.009). */
const placedIn = (propertyId: string | null, location: Point | null) => ({ ...historyEntry(), propertyId, location });

const INSIDE: Point = { lng: 0.004, lat: 0.005 };

describe("saveAnalysis", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;
  const rowsOf = (userId: string) => db().select().from(analysis).where(eq(analysis.userId, userId));

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  const locationsOf = async (userId: string) =>
    db()
      .select({
        lng: sql<number | null>`ST_X(${analysis.location}::geometry)`.mapWith(Number),
        lat: sql<number | null>`ST_Y(${analysis.location}::geometry)`.mapWith(Number),
        empty: sql<boolean>`${analysis.location} is null`,
      })
      .from(analysis)
      .where(eq(analysis.userId, userId))
      .then((rows) => rows.map((row) => (row.empty ? null : { lng: row.lng, lat: row.lat })));

  async function ownerWithProperty() {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    return { userId, propertyId };
  }

  async function rejection(userId: string, entry: ReturnType<typeof placedIn>) {
    return saveAnalysis(db(), userId, entry).catch((caught: unknown) => caught);
  }

  it("CA10: saves the report, sample label, correction and bounds with the rules version", async () => {
    const userId = await insertUser(db());
    const entry = historyEntry();
    const saved = await saveAnalysis(db(), userId, entry);
    const [row] = await rowsOf(userId);
    expect(saved).toEqual({ id: row?.id, created: true });
    expect(row).toMatchObject({ name: null, sampleLabel: "Amostra 1", phosphorusMgDm3: 8, siltPercent: null });
    expect(row).toMatchObject({ rulesVersion: RULES_VERSION, contentHash: contentHash(entry) });
    const [correction] = await db().select().from(analysisCorrection).where(eq(analysisCorrection.analysisId, saved.id));
    expect(correction).toMatchObject({ limePrnt: 85, phosphorusTargetMgDm3: null, potassiumTargetCmolcDm3: 0.3 });
    const bounds = await db().select().from(analysisRuleBound).where(eq(analysisRuleBound.analysisId, saved.id));
    expect(bounds).toHaveLength(8);
  });

  it("CA11: brings an identical analysis to the top instead of creating another", async () => {
    const userId = await insertUser(db());
    const first = await saveAnalysis(db(), userId, historyEntry());
    const stale = { name: "Talhão", lastInterpretedAt: PAST, rulesVersion: "old" };
    await db().update(analysis).set(stale).where(eq(analysis.id, first.id));
    const second = await saveAnalysis(db(), userId, historyEntry({ sampleLabel: " Amostra 1 " }));
    const rows = await rowsOf(userId);
    expect(second).toEqual({ id: first.id, created: false });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: "Talhão", rulesVersion: RULES_VERSION });
    expect(rows[0]?.lastInterpretedAt.getTime()).toBeGreaterThan(PAST.getTime());
  });

  it("CA11: creates a new item when any saved data differs", async () => {
    const userId = await insertUser(db());
    const first = await saveAnalysis(db(), userId, historyEntry());
    const second = await saveAnalysis(db(), userId, entryWithPhosphorus(9));
    expect(second.id).not.toBe(first.id);
    expect(await rowsOf(userId)).toHaveLength(2);
  });

  it("CA18: never deduplicates against another user's analysis", async () => {
    const [ana, bia] = [await insertUser(db()), await insertUser(db())];
    const first = await saveAnalysis(db(), ana, historyEntry());
    const second = await saveAnalysis(db(), bia, historyEntry());
    expect(second).toMatchObject({ created: true });
    expect(second.id).not.toBe(first.id);
  });

  it("CA11: keeps a single item under concurrent identical saves", async () => {
    const userId = await insertUser(db());
    const results = await Promise.all(Array.from({ length: 5 }, () => saveAnalysis(db(), userId, historyEntry())));
    const [row] = await rowsOf(userId);
    expect(await rowsOf(userId)).toHaveLength(1);
    expect(new Set(results.map((result) => result.id))).toEqual(new Set([row?.id]));
    expect(results.filter((result) => result.created)).toHaveLength(1);
    const corrections = await db().select().from(analysisCorrection).where(eq(analysisCorrection.analysisId, row!.id));
    expect(corrections).toHaveLength(1);
  });

  it("CA10: saves nothing when part of the analysis cannot be written", async () => {
    const userId = await insertUser(db());
    const entry = historyEntry();
    const broken = { ...entry, config: { ...entry.config, lime: { ...entry.config.lime, productId: null as never } } };
    await expect(saveAnalysis(db(), userId, broken)).rejects.toThrow();
    expect(await rowsOf(userId)).toEqual([]);
  });

  it("CA16: links the analysis to the user's own property", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    await saveAnalysis(db(), userId, linkedTo(propertyId));
    expect((await rowsOf(userId))[0]?.propertyId).toBe(propertyId);
  });

  it("CA16: saves without a property as before", async () => {
    const userId = await insertUser(db());
    await saveAnalysis(db(), userId, linkedTo(null));
    expect((await rowsOf(userId))[0]?.propertyId).toBeNull();
  });

  it.each([
    ["another user's property", async () => (await insertProperty(db(), await insertUser(db()))).id],
    ["a nonexistent property", async () => crypto.randomUUID()],
    ["a malformed property id", async () => "1 or 1=1"],
  ])("CA11: refuses %s as notFound, saving nothing", async (_case, propertyIdOf) => {
    const userId = await insertUser(db());
    const error = await saveAnalysis(db(), userId, linkedTo(await propertyIdOf())).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(AccountError);
    expect((error as AccountError).reason).toBe("notFound");
    expect(await rowsOf(userId)).toEqual([]);
  });

  it("CA16: an identical analysis saved with a new property moves to that property", async () => {
    const userId = await insertUser(db());
    const [first, second] = [await insertProperty(db(), userId, { name: "A" }), await insertProperty(db(), userId, { name: "B" })];
    await saveAnalysis(db(), userId, linkedTo(first.id));
    const again = await saveAnalysis(db(), userId, linkedTo(second.id));
    expect(again.created).toBe(false);
    expect((await rowsOf(userId)).map((row) => row.propertyId)).toEqual([second.id]);
  });

  it("CA16: an identical analysis saved without a property keeps its link", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    await saveAnalysis(db(), userId, linkedTo(propertyId));
    await saveAnalysis(db(), userId, linkedTo(null));
    expect((await rowsOf(userId)).map((row) => row.propertyId)).toEqual([propertyId]);
  });

  it("CA09: saves the position of a plot inside the linked property", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    await saveAnalysis(db(), userId, placedIn(propertyId, INSIDE));
    expect(await locationsOf(userId)).toEqual([INSIDE]);
  });

  it("CA09: saves no position for a plot that was not placed", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    await saveAnalysis(db(), userId, placedIn(propertyId, null));
    expect(await locationsOf(userId)).toEqual([null]);
  });

  it("CA10: accepts a point exactly on a vertex of the property polygon", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    await saveAnalysis(db(), userId, placedIn(propertyId, { lng: 0.009, lat: 0.009 }));
    expect(await locationsOf(userId)).toEqual([{ lng: 0.009, lat: 0.009 }]);
  });

  it("CA10: refuses a point outside the linked property as invalid, saving nothing", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    const error = await rejection(userId, placedIn(propertyId, { lng: 0.02, lat: 0.004 }));
    expect(error).toBeInstanceOf(AccountError);
    expect((error as AccountError).reason).toBe("invalid");
    expect(await rowsOf(userId)).toEqual([]);
  });

  it("CA10: refuses a point without a linked property, saving nothing", async () => {
    const userId = await insertUser(db());
    const error = await rejection(userId, placedIn(null, INSIDE));
    expect((error as AccountError).reason).toBe("invalid");
    expect(await rowsOf(userId)).toEqual([]);
  });

  it("CA10: refuses a point inside another account's property, saving nothing", async () => {
    const userId = await insertUser(db());
    const { propertyId: foreign } = await ownerWithProperty();
    expect(await rejection(userId, placedIn(foreign, INSIDE))).toBeInstanceOf(AccountError);
    expect(await rowsOf(userId)).toEqual([]);
  });

  it.each([
    ["latitude 91", { lng: 0.004, lat: 91 }],
    ["longitude -181", { lng: -181, lat: 0.004 }],
    ["text coordinates", { lng: "abc", lat: 0.004 } as unknown as Point],
    ["NaN", { lng: Number.NaN, lat: 0.004 }],
  ])("CA10: refuses %s as invalid, saving nothing", async (_case, location) => {
    const { userId, propertyId } = await ownerWithProperty();
    expect((await rejection(userId, placedIn(propertyId, location))) as AccountError).toMatchObject({ reason: "invalid" });
    expect(await rowsOf(userId)).toEqual([]);
  });

  it("CA11: reinterpreting the same plot at a new position moves the point without duplicating", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    const first = await saveAnalysis(db(), userId, placedIn(propertyId, INSIDE));
    const again = await saveAnalysis(db(), userId, placedIn(propertyId, { lng: 0.001, lat: 0.002 }));
    expect(again).toEqual({ id: first.id, created: false });
    expect(await locationsOf(userId)).toEqual([{ lng: 0.001, lat: 0.002 }]);
  });

  it("CA11: reinterpreting the same plot without a position keeps the saved point", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    await saveAnalysis(db(), userId, placedIn(propertyId, INSIDE));
    await saveAnalysis(db(), userId, placedIn(propertyId, null));
    expect(await locationsOf(userId)).toEqual([INSIDE]);
  });

  it("CA10: moving the plot to another property without a position does not carry the old point", async () => {
    const userId = await insertUser(db());
    const [first, second] = [await insertProperty(db(), userId, { name: "A" }), await insertProperty(db(), userId, { name: "B" })];
    await saveAnalysis(db(), userId, placedIn(first.id, INSIDE));
    await saveAnalysis(db(), userId, placedIn(second.id, null));
    expect(await locationsOf(userId)).toEqual([null]);
  });

  it("CA10: reinterpreting without a property keeps both the link and the saved point", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    await saveAnalysis(db(), userId, placedIn(propertyId, INSIDE));
    await saveAnalysis(db(), userId, placedIn(null, null));
    expect(await locationsOf(userId)).toEqual([INSIDE]);
  });
});
