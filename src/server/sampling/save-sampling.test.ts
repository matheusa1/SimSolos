import { asc, eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AccountError } from "@/server/account/with-account";
import { sampling, samplingSample, SAMPLING_SAMPLE_FORMAT_VERSION } from "@/server/db/schema";
import { insertProperty, insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { MAX_SAMPLES } from "./entry";
import { saveSampling } from "./save-sampling";
import type { SamplingEntry, SamplingSampleEntry } from "./types";

/** The fixture property is the square from (0 0) to (0.009 0.009). */
const INSIDE = { lng: 0.004, lat: 0.005 };
const OUTSIDE = { lng: 0.02, lat: 0.02 };

/** Distinct points inside the fixture square, 90 per row. */
const gridPoint = (i: number) => ({ lng: ((i % 90) + 1) / 10001, lat: (Math.floor(i / 90) + 1) / 10001 });

const sample = (name: string, overrides: Partial<SamplingSampleEntry> = {}): SamplingSampleEntry => ({
  clientId: `id-${name}`,
  name,
  status: "ok",
  origin: "csv",
  values: { clayPercent: "35" },
  calculated: [],
  location: null,
  ...overrides,
});

const entry = (overrides: Partial<SamplingEntry> = {}): SamplingEntry => ({
  clientKey: crypto.randomUUID(),
  name: "amostras.csv",
  fileName: "amostras.csv",
  propertyId: null,
  samples: [sample("A1")],
  ...overrides,
});

describe("saveSampling", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  const samplingsOf = (userId: string) => db().select().from(sampling).where(eq(sampling.userId, userId));

  const samplesOf = (samplingId: string) =>
    db()
      .select({
        position: samplingSample.position,
        clientId: samplingSample.clientId,
        origin: samplingSample.origin,
        name: samplingSample.name,
        status: samplingSample.status,
        values: samplingSample.values,
        calculated: samplingSample.calculated,
        formatVersion: samplingSample.formatVersion,
        lng: sql<number | null>`ST_X(${samplingSample.location}::geometry)`,
        lat: sql<number | null>`ST_Y(${samplingSample.location}::geometry)`,
      })
      .from(samplingSample)
      .where(eq(samplingSample.samplingId, samplingId))
      .orderBy(asc(samplingSample.position));

  const sampleCount = async () => (await db().select({ n: sql<number>`count(*)::int` }).from(samplingSample))[0]?.n;

  async function ownerWithProperty() {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    return { userId, propertyId };
  }

  const rejection = (userId: string, value: SamplingEntry) => saveSampling(db(), userId, value).catch((caught: unknown) => caught);

  it("CA01: saves every sample as typed, in CSV order, with status, calculated fields and position", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    const samples = [
      sample("A1", { location: INSIDE, calculated: ["sumOfBases"] }),
      sample("A2", { status: "incomplete", values: { clayPercent: "" } }),
      sample("A3", { status: "error", values: { phosphorus: "abc,1" } }),
      sample("A4", { values: { clayPercent: "40,5" } }),
      sample("A5", { status: "incomplete", values: {} }),
    ];
    const saved = await saveSampling(db(), userId, entry({ propertyId, samples }));
    const [row] = await samplingsOf(userId);
    expect(row).toMatchObject({ id: saved.id, name: "amostras.csv", fileName: "amostras.csv", propertyId });
    const rows = await samplesOf(saved.id);
    expect(rows.map((r) => [r.position, r.name, r.status, r.values, r.calculated])).toEqual([
      [0, "A1", "ok", { clayPercent: "35" }, ["sumOfBases"]],
      [1, "A2", "incomplete", { clayPercent: "" }, []],
      [2, "A3", "error", { phosphorus: "abc,1" }, []],
      [3, "A4", "ok", { clayPercent: "40,5" }, []],
      [4, "A5", "incomplete", {}, []],
    ]);
    expect(rows.map((r) => (r.lng === null ? null : { lng: Number(r.lng), lat: Number(r.lat) }))).toEqual([INSIDE, null, null, null, null]);
    expect(rows.every((r) => r.formatVersion === SAMPLING_SAMPLE_FORMAT_VERSION)).toBe(true);
  });

  it("CA07: saves a manual sampling with its name, no file, incomplete samples and their client ids", async () => {
    const userId = await insertUser(db());
    const samples = [sample("A1", { clientId: "manual-1", origin: "manual", status: "incomplete", values: {} })];
    const saved = await saveSampling(db(), userId, entry({ name: "Amostragem", fileName: null, samples }));
    expect(await samplingsOf(userId)).toMatchObject([{ id: saved.id, name: "Amostragem", propertyId: null, fileName: null }]);
    expect(await samplesOf(saved.id)).toMatchObject([{ clientId: "manual-1", origin: "manual", status: "incomplete", lng: null }]);
  });

  it("CA01: importing the same file twice creates two samplings", async () => {
    const userId = await insertUser(db());
    const first = await saveSampling(db(), userId, entry());
    const second = await saveSampling(db(), userId, entry());
    expect(second.id).not.toBe(first.id);
    expect(await samplingsOf(userId)).toHaveLength(2);
  });

  it("CA03: refuses a position outside the property polygon, saving nothing", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    const before = await sampleCount();
    const samples = [sample("A1", { location: INSIDE }), sample("A2", { location: OUTSIDE })];
    expect(await rejection(userId, entry({ propertyId, samples }))).toMatchObject({ reason: "invalid" });
    expect(await samplingsOf(userId)).toHaveLength(0);
    expect(await sampleCount()).toBe(before);
  });

  it("CA03: refuses a position without a linked property", async () => {
    const userId = await insertUser(db());
    const caught = await rejection(userId, entry({ samples: [sample("A1", { location: INSIDE })] }));
    expect(caught).toBeInstanceOf(AccountError);
    expect(caught).toMatchObject({ reason: "invalid" });
    expect(await samplingsOf(userId)).toHaveLength(0);
  });

  it("CA03: refuses another user's property, saving nothing", async () => {
    const { propertyId } = await ownerWithProperty();
    const intruder = await insertUser(db());
    const before = await sampleCount();
    const caught = await rejection(intruder, entry({ propertyId, samples: [sample("A1", { location: INSIDE })] }));
    expect(caught).toBeInstanceOf(AccountError);
    expect(await samplingsOf(intruder)).toHaveLength(0);
    expect(await sampleCount()).toBe(before);
  });

  it("CA03: one position outside among about 50 valid ones refuses all, saving nothing", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    const before = await sampleCount();
    const samples = Array.from({ length: 50 }, (_, i) => sample(`A${i}`, { location: i === 37 ? OUTSIDE : { lng: (i + 1) / 10000, lat: 0.006 } }));
    expect(await rejection(userId, entry({ propertyId, samples }))).toMatchObject({ reason: "invalid" });
    expect(await samplingsOf(userId)).toHaveLength(0);
    expect(await sampleCount()).toBe(before);
  });

  it("CA01: saves about 50 positions inside the property", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    const samples = Array.from({ length: 50 }, (_, i) => sample(`A${i}`, { location: { lng: (i + 1) / 10000, lat: 0.006 } }));
    const saved = await saveSampling(db(), userId, entry({ propertyId, samples }));
    const rows = await samplesOf(saved.id);
    expect(rows.map((r) => Number(r.lng))).toEqual(samples.map((s) => s.location?.lng));
  });

  it("CA01: saves an import as large as the samples cap, every position inside the property", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    const samples = Array.from({ length: MAX_SAMPLES }, (_, i) => sample(`A${i}`, { location: gridPoint(i) }));
    const saved = await saveSampling(db(), userId, entry({ propertyId, samples }));
    const rows = await samplesOf(saved.id);
    expect(rows).toHaveLength(MAX_SAMPLES);
    expect(rows.at(-1)).toMatchObject({ position: MAX_SAMPLES - 1, name: `A${MAX_SAMPLES - 1}` });
  }, TEST_DATABASE_TIMEOUT_MS);

  it("CA07: a retry with the same key returns the same sampling and applies the whole document sent now", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    const first = entry();
    const { id } = await saveSampling(db(), userId, first);
    const retried = { ...first, name: "Renamed", propertyId, samples: [sample("B1", { location: INSIDE }), sample("A1")] };

    expect(await saveSampling(db(), userId, retried)).toEqual({ id, updatedAt: expect.any(Date) });

    expect(await samplingsOf(userId)).toMatchObject([{ id, name: "Renamed", propertyId }]);
    expect(await samplesOf(id)).toMatchObject([{ position: 0, name: "B1", ...INSIDE }, { position: 1, name: "A1", lng: null }]);
  });

  it("the key is unique per user only, and a new import gets its own sampling", async () => {
    const one = await insertUser(db());
    const other = await insertUser(db());
    const shared = entry();
    const first = await saveSampling(db(), one, shared);
    const foreign = await saveSampling(db(), other, shared);
    const again = await saveSampling(db(), one, entry());
    expect(new Set([first.id, foreign.id, again.id]).size).toBe(3);
  });
});
