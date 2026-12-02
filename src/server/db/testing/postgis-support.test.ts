import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "./test-database";

const SQUARE_100_HA = "POLYGON((0 0, 0 0.009, 0.009 0.009, 0.009 0, 0 0))";
const BOWTIE = "POLYGON((0 0, 1 1, 1 0, 0 1, 0 0))";

describe("PostGIS support in the test database", () => {
  let testDb: TestDatabase;

  beforeAll(async () => {
    testDb = await createTestDatabase();
    await testDb.db.execute(sql`create extension if not exists postgis`);
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  it("computes geography area in hectares", async () => {
    const result = await testDb.db.execute<{ ha: number }>(
      sql`select ST_Area(ST_GeogFromText(${SQUARE_100_HA})) / 10000 as ha`,
    );
    expect(Number(result.rows[0]?.ha)).toBeCloseTo(100, -1);
    expect(Math.abs(Number(result.rows[0]?.ha) - 100)).toBeLessThan(2);
  });

  it("flags a self-intersecting polygon as invalid", async () => {
    const result = await testDb.db.execute<{ valid: boolean }>(
      sql`select ST_IsValid(ST_GeomFromText(${BOWTIE})) as valid`,
    );
    expect(result.rows[0]?.valid).toBe(false);
  });
});
