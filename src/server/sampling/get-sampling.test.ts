import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { insertProperty, insertSampling, insertUser, samplingSampleValues } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { samplingSample } from "@/server/db/schema";
import { locationPoint } from "@/server/history/location";
import { deleteProperty } from "@/server/properties/properties-repository";
import { getSampling } from "./get-sampling";

describe("getSampling", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  async function seed(userId: string, propertyId: string | null = null) {
    const { id } = await insertSampling(db(), userId, propertyId);
    const rows = [2, 0, 1].map((position) => ({
      ...samplingSampleValues(id, position),
      values: { clayPercent: `1,${position}` },
      calculated: position === 1 ? ["siltPercent"] : [],
      location: propertyId && position === 0 ? locationPoint({ lng: 0.004, lat: 0.005 }) : null,
    }));
    await db().insert(samplingSample).values(rows);
    return id;
  }

  it("CA09: reads the name and each sample's client id and origin", async () => {
    const userId = await insertUser(db());
    const { id } = await insertSampling(db(), userId);
    await db().insert(samplingSample).values([samplingSampleValues(id, 0), { ...samplingSampleValues(id, 1), clientId: "manual-1", origin: "manual" }]);
    const saved = await getSampling(db(), userId, id);
    expect(saved?.name).toBe("Samples");
    expect(saved?.samples.map((sample) => [sample.clientId, sample.origin])).toEqual([
      ["sample-0", "csv"],
      ["manual-1", "manual"],
    ]);
  });

  it("CA09: reads samples ordered by position with values as typed and the point as lng/lat", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId, { name: "Fazenda Sol" });
    const saved = await getSampling(db(), userId, await seed(userId, propertyId));
    expect(saved).toMatchObject({ fileName: "samples.csv", propertyId, propertyName: "Fazenda Sol" });
    expect(saved?.samples.map((sample) => sample.position)).toEqual([0, 1, 2]);
    expect(saved?.samples[0]).toMatchObject({ name: "Sample 0", status: "ok", values: { clayPercent: "1,0" }, location: { lng: 0.004, lat: 0.005 } });
    expect(saved?.samples[1]?.calculated).toEqual(["siltPercent"]);
    expect(saved?.samples[1]?.location).toBeNull();
  });

  it("CA08: another user's and missing ids both answer null", async () => {
    const owner = await insertUser(db());
    const other = await insertUser(db());
    const id = await seed(owner);
    expect(await getSampling(db(), other, id)).toBeNull();
    expect(await getSampling(db(), owner, "00000000-0000-4000-8000-000000000000")).toBeNull();
  });

  it("reads the sampling and its samples from one committed state", async () => {
    const userId = await insertUser(db());
    const id = await seed(userId);
    const transaction = vi.spyOn(db(), "transaction");
    await getSampling(db(), userId, id);
    expect(transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "repeatable read", accessMode: "read only" });
    transaction.mockRestore();
  });

  it("CA07: after the property is deleted the link and the positions are hidden but the sampling stays", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    const id = await seed(userId, propertyId);
    await deleteProperty(db(), userId, propertyId);
    const saved = await getSampling(db(), userId, id);
    expect(saved).toMatchObject({ propertyId: null, propertyName: null });
    expect(saved?.samples).toHaveLength(3);
    expect(saved?.samples.every((sample) => sample.location === null)).toBe(true);
  });
});
