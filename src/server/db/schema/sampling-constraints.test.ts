import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  insertAnalysis,
  insertProperty,
  insertSampling,
  insertUser,
  pgErrorCode,
  PG_UNIQUE_VIOLATION,
  samplingSampleValues,
} from "../testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "../testing/test-database";
import { analysis, property, sampling, samplingSample, user } from ".";

describe("sampling constraints", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  const samplesOf = (samplingId: string) =>
    db().select().from(samplingSample).where(eq(samplingSample.samplingId, samplingId));

  it("CA08: removes the samplings and their samples of a deleted user", async () => {
    const userId = await insertUser(db());
    const { id } = await insertSampling(db(), userId);
    await db().insert(samplingSample).values(samplingSampleValues(id, 0));
    await db().delete(user).where(eq(user.id, userId));
    expect(await db().select().from(sampling).where(eq(sampling.userId, userId))).toEqual([]);
    expect(await samplesOf(id)).toEqual([]);
  });

  it("CA07: keeps the sampling and its samples without property when the property is deleted", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    const { id } = await insertSampling(db(), userId, propertyId);
    await db().insert(samplingSample).values(samplingSampleValues(id, 0));
    await db().delete(property).where(eq(property.id, propertyId));
    const [row] = await db().select().from(sampling).where(eq(sampling.id, id));
    expect(row?.propertyId).toBeNull();
    expect(await samplesOf(id)).toHaveLength(1);
  });

  it("CA07: deletes the samples of a deleted sampling but keeps the saved analyses", async () => {
    const userId = await insertUser(db());
    const { id } = await insertSampling(db(), userId);
    await db().insert(samplingSample).values(samplingSampleValues(id, 0));
    const { id: analysisId } = await insertAnalysis(db(), userId);
    await db().delete(sampling).where(eq(sampling.id, id));
    expect(await samplesOf(id)).toEqual([]);
    expect(await db().select().from(analysis).where(eq(analysis.id, analysisId))).toHaveLength(1);
  });

  it("rejects two samples at the same position of a sampling", async () => {
    const { id } = await insertSampling(db(), await insertUser(db()));
    await db().insert(samplingSample).values(samplingSampleValues(id, 3));
    const code = await pgErrorCode(db().insert(samplingSample).values(samplingSampleValues(id, 3)));
    expect(code).toBe(PG_UNIQUE_VIOLATION);
  });

  it("stores and reads back the sample location as a geographic point", async () => {
    const { id } = await insertSampling(db(), await insertUser(db()));
    const location = sql<string>`ST_GeogFromText('POINT(-49.25 -25.43)')`;
    await db().insert(samplingSample).values({ ...samplingSampleValues(id, 0), location });
    const result = await db().execute<{ x: number; y: number }>(
      sql`select ST_X(location::geometry) as x, ST_Y(location::geometry) as y from sampling_sample where sampling_id = ${id}`,
    );
    expect(result.rows[0]).toEqual({ x: -49.25, y: -25.43 });
  });

  it("CA01: keeps the form values as typed, including invalid text, with the calculated fields", async () => {
    const { id } = await insertSampling(db(), await insertUser(db()));
    const sample = { ...samplingSampleValues(id, 0), status: "error" as const, values: { phosphorusMgDm3: "abc,1" } };
    await db().insert(samplingSample).values({ ...sample, calculated: ["siltPercent"] });
    const [row] = await samplesOf(id);
    expect(row).toMatchObject({ values: { phosphorusMgDm3: "abc,1" }, calculated: ["siltPercent"], status: "error" });
    expect(row?.formatVersion).toBe(1);
  });

  it("indexes the samplings by user and most recent update", async () => {
    const result = await db().execute<{ indexdef: string }>(
      sql`select indexdef from pg_indexes where tablename in ('sampling', 'sampling_sample') order by indexname`,
    );
    const definitions = result.rows.map((row) => row.indexdef).join("\n");
    expect(definitions).toContain("(user_id, updated_at DESC, id)");
    expect(definitions).toContain("USING gist (location)");
  });
});
