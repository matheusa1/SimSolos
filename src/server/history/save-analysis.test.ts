import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RULES_VERSION } from "@/reference-data/rules-version";
import { analysis, analysisCorrection, analysisRuleBound } from "@/server/db/schema";
import { insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { contentHash } from "./content-hash";
import { saveAnalysis } from "./save-analysis";
import { entryWithPhosphorus, historyEntry } from "./testing/fixtures";

const PAST = new Date("2026-01-01T00:00:00Z");

describe("saveAnalysis", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;
  const rowsOf = (userId: string) => db().select().from(analysis).where(eq(analysis.userId, userId));

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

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
});
