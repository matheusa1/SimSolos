import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sampling, samplingSample } from "@/server/db/schema";
import { insertProperty, insertSampling, insertUser, samplingSampleValues } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { listPropertyMapItems } from "./property-map-repository";

/** The fixture polygon (SQUARE_POLYGON_WKT) as GeoJSON. */
const square = {
  type: "Polygon",
  coordinates: [[[0, 0], [0, 0.009], [0.009, 0.009], [0.009, 0], [0, 0]]],
};

describe("property map repository", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  /** A sampling linked to the property, updated at `updatedAt`, with `positioned` located and `loose` unlocated samples. */
  async function linkedSampling(userId: string, propertyId: string, updatedAt: string, positioned: number, loose = 0) {
    const row = await insertSampling(db(), userId, propertyId);
    await db().update(sampling).set({ updatedAt: new Date(updatedAt) }).where(eq(sampling.id, row.id));
    const location = sql<string>`ST_GeogFromText('POINT(0.001 0.001)')`;
    const samples = Array.from({ length: positioned + loose }, (_, position) => ({
      ...samplingSampleValues(row.id, position),
      ...(position < positioned ? { location } : {}),
    }));
    if (samples.length > 0) await db().insert(samplingSample).values(samples);
    return row.id;
  }

  const itemOf = async (userId: string, propertyId: string) =>
    (await listPropertyMapItems(db(), userId)).find((item) => item.id === propertyId);

  it("CA03: lists only the owner's properties, newest first, with the summary fields and polygon", async () => {
    const [owner, other] = [await insertUser(db()), await insertUser(db())];
    const first = await insertProperty(db(), owner, { name: "First" });
    const second = await insertProperty(db(), owner, { name: "Second" });
    await insertProperty(db(), other, { name: "Foreign" });
    const items = await listPropertyMapItems(db(), owner);
    expect(items.map((item) => item.name)).toEqual(["Second", "First"]);
    expect(items[1]).toEqual({
      id: first.id,
      name: "First",
      municipality: null,
      notes: null,
      areaHa: 100,
      createdAt: first.createdAt,
      polygon: square,
      samplingCount: 0,
      positionedPoints: 0,
    });
    expect(items[0]?.id).toBe(second.id);
  });

  it("CA06: answers zero samplings and zero points for a property without samplings", async () => {
    const userId = await insertUser(db());
    const { id } = await insertProperty(db(), userId);
    expect(await itemOf(userId, id)).toMatchObject({ samplingCount: 0, positionedPoints: 0 });
  });

  it("CA06: answers zero points when no linked sampling has a positioned sample", async () => {
    const userId = await insertUser(db());
    const { id } = await insertProperty(db(), userId);
    await linkedSampling(userId, id, "2026-01-01T00:00:00Z", 0, 3);
    await linkedSampling(userId, id, "2026-02-01T00:00:00Z", 0);
    expect(await itemOf(userId, id)).toMatchObject({ samplingCount: 2, positionedPoints: 0 });
  });

  it("CA05: counts the linked samplings and the positioned samples of the most recently updated one", async () => {
    const userId = await insertUser(db());
    const { id } = await insertProperty(db(), userId);
    await linkedSampling(userId, id, "2026-03-01T00:00:00Z", 5);
    await linkedSampling(userId, id, "2026-04-01T00:00:00Z", 2, 4);
    await linkedSampling(userId, id, "2026-02-01T00:00:00Z", 7);
    expect(await itemOf(userId, id)).toMatchObject({ samplingCount: 3, positionedPoints: 2 });
  });

  it("CA05: skips a newer linked sampling without positioned samples", async () => {
    const userId = await insertUser(db());
    const { id } = await insertProperty(db(), userId);
    await linkedSampling(userId, id, "2026-03-01T00:00:00Z", 4);
    await linkedSampling(userId, id, "2026-05-01T00:00:00Z", 0, 6);
    expect(await itemOf(userId, id)).toMatchObject({ samplingCount: 2, positionedPoints: 4 });
  });

  it("CA05: ignores unlinked samplings and samplings of other properties", async () => {
    const userId = await insertUser(db());
    const [mine, sibling] = [await insertProperty(db(), userId, { name: "A" }), await insertProperty(db(), userId, { name: "B" })];
    await linkedSampling(userId, mine.id, "2026-01-01T00:00:00Z", 3);
    await linkedSampling(userId, sibling.id, "2026-06-01T00:00:00Z", 9);
    await insertSampling(db(), userId);
    expect(await itemOf(userId, mine.id)).toMatchObject({ samplingCount: 1, positionedPoints: 3 });
    expect(await itemOf(userId, sibling.id)).toMatchObject({ samplingCount: 1, positionedPoints: 9 });
  });

  it("CA05: never counts another user's samplings, even linked to the property", async () => {
    const [owner, intruder] = [await insertUser(db()), await insertUser(db())];
    const { id } = await insertProperty(db(), owner);
    await linkedSampling(owner, id, "2026-01-01T00:00:00Z", 1);
    await linkedSampling(intruder, id, "2026-09-01T00:00:00Z", 8);
    expect(await itemOf(owner, id)).toMatchObject({ samplingCount: 1, positionedPoints: 1 });
  });
});
