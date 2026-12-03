import { asc, eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AccountError } from "@/server/account/with-account";
import { sampling, samplingSample } from "@/server/db/schema";
import { insertProperty, insertSampling, insertUser, samplingSampleValues } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { MAX_SAMPLES } from "./entry";
import { updateSamplingPlacement } from "./update-sampling";

const INSIDE = { lng: 0.004, lat: 0.005 };
const OTHER_INSIDE = { lng: 0.002, lat: 0.006 };
const OUTSIDE = { lng: 1, lat: 1 };
const OLD_UPDATED_AT = new Date("2020-01-01T00:00:00Z");

describe("updateSamplingPlacement", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  /** A user's sampling of two samples linked to property A, the first one placed inside it. */
  async function savedSampling() {
    const userId = await insertUser(db());
    const first = await insertProperty(db(), userId, { name: "Farm A" });
    const second = await insertProperty(db(), userId, { name: "Farm B" });
    const row = await insertSampling(db(), userId, first.id);
    await db().update(sampling).set({ updatedAt: OLD_UPDATED_AT }).where(eq(sampling.id, row.id));
    await db()
      .insert(samplingSample)
      .values([
        { ...samplingSampleValues(row.id, 0), location: sql`ST_SetSRID(ST_MakePoint(0.004, 0.005), 4326)::geography` },
        samplingSampleValues(row.id, 1),
      ]);
    return { userId, samplingId: row.id, firstPropertyId: first.id, secondPropertyId: second.id };
  }

  /** A user's sampling of `count` unplaced samples saved at positions 0..count-1, plus its property. */
  async function largeSampling(count: number) {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    const row = await insertSampling(db(), userId, propertyId);
    await db().insert(samplingSample).values(Array.from({ length: count }, (_, position) => samplingSampleValues(row.id, position)));
    return { userId, samplingId: row.id, propertyId };
  }

  const insideGrid = (count: number) => Array.from({ length: count }, (_, i) => ({ lng: (i + 1) / 10000, lat: (i + 1) / 8000 }));

  async function stateOf(samplingId: string) {
    const [header] = await db().select().from(sampling).where(eq(sampling.id, samplingId));
    const samples = await db()
      .select({ id: samplingSample.id, position: samplingSample.position, point: sql<string | null>`ST_AsText(${samplingSample.location})` })
      .from(samplingSample)
      .where(eq(samplingSample.samplingId, samplingId))
      .orderBy(asc(samplingSample.position));
    return { header, samples };
  }

  async function samplingCount(userId: string) {
    return (await db().select().from(sampling).where(eq(sampling.userId, userId))).length;
  }

  it("CA02: rewrites the same sampling with the new link and positions", async () => {
    const { userId, samplingId, secondPropertyId } = await savedSampling();
    const before = await stateOf(samplingId);
    await updateSamplingPlacement(db(), userId, samplingId, { propertyId: secondPropertyId, locations: [OTHER_INSIDE, INSIDE] });
    const after = await stateOf(samplingId);
    expect(after.header?.propertyId).toBe(secondPropertyId);
    expect(after.header?.updatedAt.getTime()).toBeGreaterThan(OLD_UPDATED_AT.getTime());
    expect(after.samples.map((sample) => sample.point)).toEqual(["POINT(0.002 0.006)", "POINT(0.004 0.005)"]);
    expect(after.samples.map((sample) => sample.id)).toEqual(before.samples.map((sample) => sample.id));
    expect(await samplingCount(userId)).toBe(1);
  });

  it("CA02: removes the link when every position is cleared", async () => {
    const { userId, samplingId } = await savedSampling();
    await updateSamplingPlacement(db(), userId, samplingId, { propertyId: null, locations: [null, null] });
    const after = await stateOf(samplingId);
    expect(after.header?.propertyId).toBeNull();
    expect(after.samples.map((sample) => sample.point)).toEqual([null, null]);
  });

  /** The call fails with the given reason and leaves the sampling exactly as it was. */
  async function expectRejectedUnchanged(samplingId: string, call: Promise<void>, reason: "notFound" | "invalid") {
    const before = await stateOf(samplingId);
    await expect(call).rejects.toEqual(new AccountError(reason));
    expect(await stateOf(samplingId)).toEqual(before);
  }

  it("CA03: saves nothing when a position lies outside the property", async () => {
    const { userId, samplingId, secondPropertyId } = await savedSampling();
    const call = updateSamplingPlacement(db(), userId, samplingId, { propertyId: secondPropertyId, locations: [INSIDE, OUTSIDE] });
    await expectRejectedUnchanged(samplingId, call, "invalid");
  });

  it("CA03: refuses a position without a linked property", async () => {
    const { userId, samplingId } = await savedSampling();
    const call = updateSamplingPlacement(db(), userId, samplingId, { propertyId: null, locations: [INSIDE, null] });
    await expectRejectedUnchanged(samplingId, call, "invalid");
  });

  it("CA03: refuses another user's property", async () => {
    const { userId, samplingId } = await savedSampling();
    const foreign = await insertProperty(db(), await insertUser(db()));
    const call = updateSamplingPlacement(db(), userId, samplingId, { propertyId: foreign.id, locations: [null, null] });
    await expectRejectedUnchanged(samplingId, call, "notFound");
  });

  it("CA03: refuses a number of positions different from the saved samples", async () => {
    const { userId, samplingId, firstPropertyId } = await savedSampling();
    const call = updateSamplingPlacement(db(), userId, samplingId, { propertyId: firstPropertyId, locations: [INSIDE] });
    await expectRejectedUnchanged(samplingId, call, "invalid");
  });

  it("CA08: answers another user's sampling as missing and leaves it untouched", async () => {
    const { samplingId } = await savedSampling();
    const strangerId = await insertUser(db());
    const call = updateSamplingPlacement(db(), strangerId, samplingId, { propertyId: null, locations: [null, null] });
    await expectRejectedUnchanged(samplingId, call, "notFound");
  });

  it.each(["00000000-0000-4000-8000-000000000000", "not-a-uuid"])("CA08: answers the id %s as missing", async (id) => {
    const { userId } = await savedSampling();
    await expect(updateSamplingPlacement(db(), userId, id, { propertyId: null, locations: [] })).rejects.toEqual(new AccountError("notFound"));
  });

  it("CA02: places about 50 samples at once, each at the position of its order", async () => {
    const { userId, samplingId, propertyId } = await largeSampling(50);
    const locations = [...insideGrid(49), null];
    await updateSamplingPlacement(db(), userId, samplingId, { propertyId, locations });
    const points = (await stateOf(samplingId)).samples.map((sample) => sample.point);
    expect(points.slice(0, 49)).toEqual(locations.slice(0, 49).map((l) => `POINT(${l?.lng} ${l?.lat})`));
    expect(points[49]).toBeNull();
  });

  it("CA03: one position outside among many valid ones refuses all and saves nothing", async () => {
    const { userId, samplingId, propertyId } = await largeSampling(30);
    const locations = [...insideGrid(14), OUTSIDE, ...insideGrid(15)];
    await expectRejectedUnchanged(samplingId, updateSamplingPlacement(db(), userId, samplingId, { propertyId, locations }), "invalid");
  });

  it("CA02: validates and rewrites as many positions as the samples cap in one batch", async () => {
    const { userId, samplingId, propertyId } = await largeSampling(MAX_SAMPLES);
    const locations = Array.from({ length: MAX_SAMPLES }, (_, i) => ({ lng: ((i % 90) + 1) / 10001, lat: (Math.floor(i / 90) + 1) / 10001 }));
    await updateSamplingPlacement(db(), userId, samplingId, { propertyId, locations });
    const after = await stateOf(samplingId);
    expect(after.samples.filter((sample) => sample.point !== null)).toHaveLength(MAX_SAMPLES);
  }, TEST_DATABASE_TIMEOUT_MS);
});

