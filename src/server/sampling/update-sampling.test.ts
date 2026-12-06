import { asc, eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AccountError } from "@/server/account/with-account";
import { sampling, samplingSample } from "@/server/db/schema";
import { insertProperty, insertSampling, insertUser, samplingSampleValues } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { deleteSampling } from "./delete-sampling";
import { MAX_SAMPLES } from "./document";
import type { SamplingDocument, SamplingSampleEntry } from "./types";
import { MissingPropertyError } from "./write-samples";
import { updateSampling } from "./update-sampling";

const INSIDE = { lng: 0.004, lat: 0.005 };
const OTHER_INSIDE = { lng: 0.002, lat: 0.006 };
const OUTSIDE = { lng: 1, lat: 1 };
const OLD_UPDATED_AT = new Date("2020-01-01T00:00:00Z");

const sample = (clientId: string, overrides: Partial<SamplingSampleEntry> = {}): SamplingSampleEntry => ({
  clientId,
  name: clientId.toUpperCase(),
  status: "ok",
  origin: "csv",
  values: { clayPercent: "35" },
  calculated: [],
  location: null,
  ...overrides,
});

const document = (overrides: Partial<SamplingDocument> = {}): SamplingDocument => ({
  name: "Talhão norte",
  propertyId: null,
  samples: [sample("sample-0"), sample("sample-1")],
  ...overrides,
});

const insideGrid = (count: number) => Array.from({ length: count }, (_, i) => ({ lng: ((i % 90) + 1) / 10001, lat: (Math.floor(i / 90) + 1) / 10001 }));

describe("updateSampling", () => {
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

  async function stateOf(samplingId: string) {
    const [header] = await db().select().from(sampling).where(eq(sampling.id, samplingId));
    const samples = await db()
      .select({
        position: samplingSample.position,
        clientId: samplingSample.clientId,
        name: samplingSample.name,
        status: samplingSample.status,
        origin: samplingSample.origin,
        values: samplingSample.values,
        point: sql<string | null>`ST_AsText(${samplingSample.location})`,
      })
      .from(samplingSample)
      .where(eq(samplingSample.samplingId, samplingId))
      .orderBy(asc(samplingSample.position));
    return { header, samples };
  }

  const samplingCount = async (userId: string) => (await db().select().from(sampling).where(eq(sampling.userId, userId))).length;

  it("CA07: rewrites the same sampling with the new name, link, values and positions", async () => {
    const { userId, samplingId, secondPropertyId } = await savedSampling();
    const samples = [sample("sample-0", { location: OTHER_INSIDE, values: { clayPercent: "40" } }), sample("sample-1", { location: INSIDE })];
    await updateSampling(db(), userId, samplingId, document({ propertyId: secondPropertyId, samples }));
    const after = await stateOf(samplingId);
    expect(after.header).toMatchObject({ name: "Talhão norte", propertyId: secondPropertyId, fileName: "samples.csv" });
    expect(after.header?.updatedAt.getTime()).toBeGreaterThan(OLD_UPDATED_AT.getTime());
    expect(after.samples.map((s) => [s.clientId, s.values, s.point])).toEqual([
      ["sample-0", { clayPercent: "40" }, "POINT(0.002 0.006)"],
      ["sample-1", { clayPercent: "35" }, "POINT(0.004 0.005)"],
    ]);
    expect(await samplingCount(userId)).toBe(1);
  });

  it("CA07: replaces the list of samples: removed ones go, added ones come in their order", async () => {
    const { userId, samplingId } = await savedSampling();
    const samples = [sample("manual-x", { origin: "manual", status: "incomplete", values: {} }), sample("sample-0")];
    await updateSampling(db(), userId, samplingId, document({ samples }));
    const after = await stateOf(samplingId);
    expect(after.samples.map((s) => [s.position, s.clientId, s.origin, s.status])).toEqual([
      [0, "manual-x", "manual", "incomplete"],
      [1, "sample-0", "csv", "ok"],
    ]);
  });

  it("CA07: removes the link when every position is cleared", async () => {
    const { userId, samplingId } = await savedSampling();
    await updateSampling(db(), userId, samplingId, document());
    const after = await stateOf(samplingId);
    expect(after.header?.propertyId).toBeNull();
    expect(after.samples.map((s) => s.point)).toEqual([null, null]);
  });

  /** The call fails with the given reason and leaves the sampling exactly as it was. */
  async function expectRejectedUnchanged(samplingId: string, call: Promise<unknown>, reason: "notFound" | "invalid") {
    const before = await stateOf(samplingId);
    await expect(call).rejects.toEqual(new AccountError(reason));
    expect(await stateOf(samplingId)).toEqual(before);
  }

  it("CA03: saves nothing when a position lies outside the property", async () => {
    const { userId, samplingId, secondPropertyId } = await savedSampling();
    const samples = [sample("a", { location: INSIDE }), sample("b", { location: OUTSIDE })];
    const call = updateSampling(db(), userId, samplingId, document({ name: "Other", propertyId: secondPropertyId, samples }));
    await expectRejectedUnchanged(samplingId, call, "invalid");
  });

  it("CA03: refuses a position without a linked property", async () => {
    const { userId, samplingId } = await savedSampling();
    const call = updateSampling(db(), userId, samplingId, document({ samples: [sample("a", { location: INSIDE })] }));
    await expectRejectedUnchanged(samplingId, call, "invalid");
  });

  it("CA03: refuses another user's property", async () => {
    const { userId, samplingId } = await savedSampling();
    const foreign = await insertProperty(db(), await insertUser(db()));
    const before = await stateOf(samplingId);
    const call = updateSampling(db(), userId, samplingId, document({ propertyId: foreign.id }));
    await expect(call).rejects.toBeInstanceOf(MissingPropertyError);
    expect(await stateOf(samplingId)).toEqual(before);
  });

  it("answers another user's sampling as missing and leaves it untouched", async () => {
    const { samplingId } = await savedSampling();
    const call = updateSampling(db(), await insertUser(db()), samplingId, document({ name: "Hijacked" }));
    await expectRejectedUnchanged(samplingId, call, "notFound");
  });

  it.each(["00000000-0000-4000-8000-000000000000", "not-a-uuid"])("answers the id %s as missing", async (id) => {
    const { userId } = await savedSampling();
    await expect(updateSampling(db(), userId, id, document())).rejects.toEqual(new AccountError("notFound"));
  });

  it("CA11: a rewrite of a deleted sampling answers notFound and does not bring it back", async () => {
    const { userId, samplingId } = await savedSampling();
    await deleteSampling(db(), userId, samplingId);
    await expect(updateSampling(db(), userId, samplingId, document())).rejects.toEqual(new AccountError("notFound"));
    expect(await samplingCount(userId)).toBe(0);
    expect(await db().select().from(samplingSample).where(eq(samplingSample.samplingId, samplingId))).toHaveLength(0);
  });

  it("CA07: rewrites as many samples as the cap, every one placed", async () => {
    const { userId, samplingId, firstPropertyId } = await savedSampling();
    const locations = insideGrid(MAX_SAMPLES);
    const samples = locations.map((location, i) => sample(`s-${i}`, { location }));
    await updateSampling(db(), userId, samplingId, document({ propertyId: firstPropertyId, samples }));
    const after = await stateOf(samplingId);
    expect(after.samples.filter((s) => s.point !== null)).toHaveLength(MAX_SAMPLES);
  }, TEST_DATABASE_TIMEOUT_MS);
});
