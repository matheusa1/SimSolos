import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { insertAnalysis, insertUser } from "../testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "../testing/test-database";
import { analysis } from ".";

const SAMPLES = [0, 4, 0.1, 0.30000000000000004, 1 / 3, 1e-7, 123456789.123456, Number.MAX_SAFE_INTEGER, 1e21];

describe("numeric columns", () => {
  let testDb: TestDatabase;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  it.each(SAMPLES)("round-trips %s as the same JS number", async (value) => {
    const userId = await insertUser(testDb.db);
    const { id } = await insertAnalysis(testDb.db, userId, { phCaCl2: value, sandPercent: value });
    const [row] = await testDb.db.select().from(analysis).where(eq(analysis.id, id));
    expect([row?.phCaCl2, row?.sandPercent]).toEqual([value, value]);
  });

  it("keeps optional numeric columns as null", async () => {
    const { sandPercent, calcium } = await insertAnalysis(testDb.db, await insertUser(testDb.db));
    expect([sandPercent, calcium]).toEqual([null, null]);
  });
});
