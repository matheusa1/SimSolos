import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AccountError } from "@/server/account/with-account";
import { analysis, sampling, samplingSample } from "@/server/db/schema";
import { insertAnalysis, insertSampling, insertUser, samplingSampleValues } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { deleteSampling } from "./delete-sampling";

describe("deleteSampling", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  async function seed(userId: string) {
    const { id } = await insertSampling(db(), userId);
    await db().insert(samplingSample).values([samplingSampleValues(id, 0), samplingSampleValues(id, 1)]);
    return id;
  }

  it("CA07: deletes the sampling and its samples but keeps the user's analyses", async () => {
    const userId = await insertUser(db());
    const id = await seed(userId);
    const kept = await insertAnalysis(db(), userId);
    await deleteSampling(db(), userId, id);
    expect(await db().select().from(sampling).where(eq(sampling.id, id))).toHaveLength(0);
    expect(await db().select().from(samplingSample).where(eq(samplingSample.samplingId, id))).toHaveLength(0);
    expect(await db().select().from(analysis).where(eq(analysis.id, kept.id))).toHaveLength(1);
  });

  it("CA08: another user's or missing sampling fails as notFound and nothing is deleted", async () => {
    const owner = await insertUser(db());
    const other = await insertUser(db());
    const id = await seed(owner);
    await expect(deleteSampling(db(), other, id)).rejects.toEqual(new AccountError("notFound"));
    await expect(deleteSampling(db(), owner, "00000000-0000-4000-8000-000000000000")).rejects.toEqual(new AccountError("notFound"));
    expect(await db().select().from(samplingSample).where(eq(samplingSample.samplingId, id))).toHaveLength(2);
  });
});
