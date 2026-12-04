import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RULES_VERSION } from "@/reference-data/rules-version";
import { interpretAnalysis } from "@/server/analysis/interpret-analysis";
import { analysis, analysisCorrection } from "@/server/db/schema";
import { correctionValues, insertAnalysis, insertProperty, insertUser } from "@/server/db/testing/fixtures";
import { deleteProperty } from "@/server/properties/properties-repository";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { contentHash } from "./content-hash";
import { parseHistoryEntry } from "./entry";
import { getAnalysis } from "./get-analysis";
import { saveAnalysis } from "./save-analysis";
import { historyEntry, rawConfig, rawEntry, rawOverrides } from "./testing/fixtures";

describe("getAnalysis", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  async function savedFor(userId: string, entry = historyEntry()) {
    const { id } = await saveAnalysis(db(), userId, entry);
    return id;
  }

  it("CA14: returns the saved inputs in the shape interpretAnalysis takes", async () => {
    const userId = await insertUser(db());
    const id = await savedFor(userId);
    const saved = await getAnalysis(db(), userId, id);
    expect(saved).toMatchObject({ id, name: null, sampleLabel: "Amostra 1", propertyName: null, rulesVersion: RULES_VERSION });
    expect(saved?.input).toMatchObject({ phosphorus: 8, sandPercent: 40.5, potassiumUnit: "cmolc/dm3" });
    expect(saved?.input.siltPercent).toBeUndefined();
    expect(saved?.config.phosphorus).toEqual({ productId: "tripleSuperphosphate", p2o5Percent: 46, efficiencyPercent: 30 });
    expect(saved?.overrides).toEqual(rawOverrides);
    const reinterpreted = interpretAnalysis(saved?.input, saved?.config, saved?.overrides);
    expect(reinterpreted).toEqual(interpretAnalysis(rawEntry.input, rawConfig, rawOverrides));
  });

  it("CA11: reads back values that hash exactly as the saved entry", async () => {
    const userId = await insertUser(db());
    const entry = historyEntry({ overrides: undefined, sampleLabel: undefined });
    const saved = await getAnalysis(db(), userId, await savedFor(userId, entry));
    expect(saved?.overrides).toEqual({});
    const reparsed = parseHistoryEntry({ ...saved!, overrides: saved?.overrides });
    expect(reparsed && contentHash(reparsed)).toBe(contentHash(entry));
  });

  it("CA14: reading does not change the analysis", async () => {
    const userId = await insertUser(db());
    const id = await savedFor(userId);
    const [before] = await db().select().from(analysis).where(eq(analysis.id, id));
    await getAnalysis(db(), userId, id);
    const [after] = await db().select().from(analysis).where(eq(analysis.id, id));
    expect(after).toEqual(before);
  });

  it("CA16: returns the name of the linked property", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId, { name: "Fazenda Sol" });
    const id = await savedFor(userId, { ...historyEntry(), propertyId });
    expect((await getAnalysis(db(), userId, id))?.propertyName).toBe("Fazenda Sol");
  });

  it("CT14/CA13: returns the exact saved position of the plot", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    const location = { lng: 0.004, lat: 0.005 };
    const id = await savedFor(userId, { ...historyEntry(), propertyId, location });
    expect((await getAnalysis(db(), userId, id))?.location).toEqual(location);
  });

  it("CT14/CA13: returns null location for an analysis saved without a position", async () => {
    const userId = await insertUser(db());
    const saved = await getAnalysis(db(), userId, await savedFor(userId));
    expect(saved).not.toBeNull();
    expect(saved?.location).toBeNull();
  });

  it("CT14/CA13: reading the position does not move the analysis in the history", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    const id = await savedFor(userId, { ...historyEntry(), propertyId, location: { lng: 0.004, lat: 0.005 } });
    const [before] = await db().select().from(analysis).where(eq(analysis.id, id));
    await getAnalysis(db(), userId, id);
    const [after] = await db().select({ at: analysis.lastInterpretedAt }).from(analysis).where(eq(analysis.id, id));
    expect(after?.at).toEqual(before?.lastInterpretedAt);
  });

  it("CA16: still reopens the analysis after its property is deleted", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    const id = await savedFor(userId, { ...historyEntry(), propertyId });
    await deleteProperty(db(), userId, propertyId);
    expect(await getAnalysis(db(), userId, id)).toMatchObject({ id, propertyName: null });
  });

  it("CA11: never reveals the name of a property that belongs to another account", async () => {
    const userId = await insertUser(db());
    const otherId = await insertUser(db());
    const { id: foreignPropertyId } = await insertProperty(db(), otherId, { name: "Fazenda Alheia" });
    const { id } = await insertAnalysis(db(), userId, { propertyId: foreignPropertyId });
    await db().insert(analysisCorrection).values(correctionValues(id));
    expect((await getAnalysis(db(), userId, id))?.propertyName).toBeNull();
  });

  it.each([
    ["another user's id", async (owner: string) => savedFor(owner)],
    ["a nonexistent id", async () => crypto.randomUUID()],
    ["a malformed id", async () => "1 or 1=1"],
  ])("CA18: answers not found for %s", async (_case, idOf) => {
    const id = await idOf(await insertUser(db()));
    expect(await getAnalysis(db(), await insertUser(db()), id)).toBeNull();
  });
});
