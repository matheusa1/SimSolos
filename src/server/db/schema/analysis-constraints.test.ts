import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  analysisValues,
  correctionValues,
  insertAnalysis,
  insertUser,
  pgErrorCode,
  PG_FOREIGN_KEY_VIOLATION,
  PG_INVALID_TEXT_REPRESENTATION,
  PG_UNIQUE_VIOLATION,
} from "../testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "../testing/test-database";
import { analysis, analysisCorrection, analysisRuleBound, user } from ".";

describe("analysis constraints", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  it("rejects a second analysis with the same content hash for the same user", async () => {
    const userId = await insertUser(db());
    await insertAnalysis(db(), userId, { contentHash: "same" });
    const code = await pgErrorCode(db().insert(analysis).values(analysisValues(userId, { contentHash: "same" })));
    expect(code).toBe(PG_UNIQUE_VIOLATION);
  });

  it("allows the same content hash for different users", async () => {
    const [first, second] = [await insertUser(db()), await insertUser(db())];
    await insertAnalysis(db(), first, { contentHash: "shared" });
    await expect(insertAnalysis(db(), second, { contentHash: "shared" })).resolves.toBeDefined();
  });

  it("rejects an analysis of a nonexistent user", async () => {
    const code = await pgErrorCode(db().insert(analysis).values(analysisValues("missing-user")));
    expect(code).toBe(PG_FOREIGN_KEY_VIOLATION);
  });

  it("rejects a potassium unit outside the enum", async () => {
    const userId = await insertUser(db());
    const values = analysisValues(userId, { potassiumUnit: "g/kg" as never });
    expect(await pgErrorCode(db().insert(analysis).values(values))).toBe(PG_INVALID_TEXT_REPRESENTATION);
  });

  it("keeps a single correction per analysis", async () => {
    const { id } = await insertAnalysis(db(), await insertUser(db()));
    await db().insert(analysisCorrection).values(correctionValues(id));
    const code = await pgErrorCode(db().insert(analysisCorrection).values(correctionValues(id)));
    expect(code).toBe(PG_UNIQUE_VIOLATION);
  });

  it("rejects a correction of a nonexistent analysis", async () => {
    const code = await pgErrorCode(db().insert(analysisCorrection).values(correctionValues(crypto.randomUUID())));
    expect(code).toBe(PG_FOREIGN_KEY_VIOLATION);
  });

  it("identifies a saved bound by analysis, rule and position", async () => {
    const { id } = await insertAnalysis(db(), await insertUser(db()));
    const bound = { analysisId: id, ruleId: "phosphorus", position: 0, upperBound: 3 };
    await db().insert(analysisRuleBound).values([bound, { ...bound, position: 1 }, { ...bound, ruleId: "potassium" }]);
    expect(await pgErrorCode(db().insert(analysisRuleBound).values(bound))).toBe(PG_UNIQUE_VIOLATION);
  });

  it("removes correction and bounds when the analysis is deleted", async () => {
    const { id } = await insertAnalysis(db(), await insertUser(db()));
    await db().insert(analysisCorrection).values(correctionValues(id));
    await db().insert(analysisRuleBound).values({ analysisId: id, ruleId: "phosphorus", position: 0, upperBound: 3 });
    await db().delete(analysis).where(eq(analysis.id, id));
    const corrections = await db().select().from(analysisCorrection).where(eq(analysisCorrection.analysisId, id));
    const bounds = await db().select().from(analysisRuleBound).where(eq(analysisRuleBound.analysisId, id));
    expect([corrections, bounds]).toEqual([[], []]);
  });

  it("removes the analyses of a deleted user", async () => {
    const userId = await insertUser(db());
    await insertAnalysis(db(), userId);
    await db().delete(user).where(eq(user.id, userId));
    expect(await db().select().from(analysis).where(eq(analysis.userId, userId))).toEqual([]);
  });

  it("indexes the history by user and most recent interpretation", async () => {
    const result = await db().execute<{ indexdef: string }>(
      sql`select indexdef from pg_indexes where tablename = 'analysis' and indexdef like '%last_interpreted_at%'`,
    );
    expect(result.rows.map((row) => row.indexdef)).toEqual([
      expect.stringContaining("(user_id, last_interpreted_at DESC, id)"),
    ]);
  });
});
