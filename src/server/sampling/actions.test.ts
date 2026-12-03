import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sampling } from "@/server/db/schema";
import { insertSampling, insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { accountState, signIn } from "@/server/history/testing/account-stub";
import * as actions from "./actions";

vi.mock("@/server/account", async () => (await import("@/server/history/testing/account-stub")).accountModuleStub);
vi.mock("@/server/db/client", async () => {
  const { accountState: state } = await import("@/server/history/testing/account-stub");
  return { getDb: () => state.db };
});

const { deleteSamplingAction, getSamplingAction, saveSamplingAction, updateSamplingPlacementAction } = actions;

const rawEntry = () => ({
  clientKey: crypto.randomUUID(),
  fileName: "amostras.csv",
  propertyId: null,
  samples: [{ name: "A1", status: "ok", values: { clayPercent: "35" }, calculated: [], location: null }],
});
const notFound = { ok: false, reason: "notFound" };

describe("sampling server actions", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;
  const countOf = async () => (await db().select().from(sampling)).length;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  beforeEach(() => {
    accountState.db = testDb.db;
    accountState.session = { status: "guest" };
  });

  afterAll(() => testDb.close());

  it("exposes only actions that take client arguments, never a user id or database", () => {
    expect(Object.keys(actions).sort()).toEqual([
      "deleteSamplingAction",
      "getSamplingAction",
      "saveSamplingAction",
      "updateSamplingPlacementAction",
    ]);
  });

  it("CA01: saves for the signed-in user and reads it back (CA05)", async () => {
    const userId = await insertUser(db());
    signIn(userId);
    const saved = await saveSamplingAction(rawEntry());
    if (!saved.ok) throw new Error("save failed");
    const read = await getSamplingAction(saved.data.id);
    expect(read).toMatchObject({ ok: true, data: { fileName: "amostras.csv", samples: [{ name: "A1", position: 0 }] } });
  });

  it("CA01: refuses a visitor and saves nothing", async () => {
    const before = await countOf();
    expect(await saveSamplingAction(rawEntry())).toEqual({ ok: false, reason: "unauthenticated" });
    expect(await countOf()).toBe(before);
  });

  it.each([undefined, {}, { ...rawEntry(), samples: [] }])("CA01: rejects the invalid entry %j", async (raw) => {
    signIn(await insertUser(db()));
    const before = await countOf();
    expect(await saveSamplingAction(raw)).toEqual({ ok: false, reason: "invalid" });
    expect(await countOf()).toBe(before);
  });

  it("CA02: updates the placement of the user's sampling", async () => {
    const userId = await insertUser(db());
    signIn(userId);
    const { id } = await insertSampling(db(), userId, null);
    expect(await updateSamplingPlacementAction(id, { propertyId: null, locations: [] })).toEqual({ ok: true, data: undefined });
  });

  it("CA02: rejects an invalid placement", async () => {
    const userId = await insertUser(db());
    signIn(userId);
    const { id } = await insertSampling(db(), userId, null);
    expect(await updateSamplingPlacementAction(id, "x")).toEqual({ ok: false, reason: "invalid" });
  });

  it("CA08: answers someone else's, missing and malformed ids the same way", async () => {
    const { id } = await insertSampling(db(), await insertUser(db()), null);
    signIn(await insertUser(db()));
    const placement = { propertyId: null, locations: [] };
    for (const target of [id, crypto.randomUUID(), "x' or '1'='1", 7, undefined]) {
      expect(await getSamplingAction(target)).toEqual(notFound);
      expect(await updateSamplingPlacementAction(target, placement)).toEqual(notFound);
      expect(await deleteSamplingAction(target)).toEqual(notFound);
    }
    expect(await db().select().from(sampling).where(eq(sampling.id, id))).toHaveLength(1);
  });

  it("CA07: deletes the sampling, then get answers notFound", async () => {
    const userId = await insertUser(db());
    signIn(userId);
    const { id } = await insertSampling(db(), userId, null);
    expect(await deleteSamplingAction(id)).toEqual({ ok: true, data: undefined });
    expect(await getSamplingAction(id)).toEqual(notFound);
  });

  it("CA08: refuses visitors on every action", async () => {
    const { id } = await insertSampling(db(), await insertUser(db()), null);
    const refused = { ok: false, reason: "unauthenticated" };
    expect(await getSamplingAction(id)).toEqual(refused);
    expect(await updateSamplingPlacementAction(id, { propertyId: null, locations: [] })).toEqual(refused);
    expect(await deleteSamplingAction(id)).toEqual(refused);
    expect(await db().select().from(sampling).where(eq(sampling.id, id))).toHaveLength(1);
  });

  it("reports unavailable when the database is down, without throwing", async () => {
    const userId = await insertUser(db());
    const closedDb = await createTestDatabase();
    await closedDb.close();
    signIn(userId);
    accountState.db = closedDb.db;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const unavailable = { ok: false, reason: "unavailable" };
    expect(await saveSamplingAction(rawEntry())).toEqual(unavailable);
    expect(await getSamplingAction(crypto.randomUUID())).toEqual(unavailable);
    expect(await deleteSamplingAction(crypto.randomUUID())).toEqual(unavailable);
  }, TEST_DATABASE_TIMEOUT_MS);
});
