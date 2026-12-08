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

const { deleteSamplingAction, getSamplingAction, saveSamplingAction, updateSamplingAction } = actions;

const rawSample = (clientId: string, name: string) => ({ clientId, name, status: "ok", origin: "csv", values: { clayPercent: "35" }, calculated: [], location: null });
const rawDocument = (name = "amostras.csv") => ({ name, propertyId: null, samples: [rawSample("sample-0", "A1")] });
const rawEntry = () => ({ clientKey: crypto.randomUUID(), fileName: "amostras.csv", ...rawDocument() });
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

  /** The account the browser believes is connected: the one signed in. */
  let currentUser = "";
  const signInAs = (userId: string) => {
    currentUser = userId;
    signIn(userId);
  };

  it("exposes only actions that take client arguments, never a user id or database", () => {
    expect(Object.keys(actions).sort()).toEqual([
      "deleteSamplingAction",
      "getSamplingAction",
      "saveSamplingAction",
      "updateSamplingAction",
    ]);
  });

  it("CA07: saves for the signed-in user and reads it back (CA05)", async () => {
    const userId = await insertUser(db());
    signInAs(userId);
    const saved = await saveSamplingAction(rawEntry(), currentUser);
    if (!saved.ok) throw new Error("save failed");
    const read = await getSamplingAction(saved.data.id);
    expect(read).toMatchObject({ ok: true, data: { name: "amostras.csv", fileName: "amostras.csv", samples: [{ clientId: "sample-0", name: "A1", origin: "csv", position: 0 }] } });
  });

  it("refuses to write for another account than the one the browser prepared the change for", async () => {
    const userId = await insertUser(db());
    signInAs(userId);
    const { id } = await insertSampling(db(), userId, null);
    const before = await countOf();
    const invalid = { ok: false, reason: "invalid" };
    for (const expected of [await insertUser(db()), undefined]) {
      expect(await saveSamplingAction(rawEntry(), expected)).toEqual(invalid);
      expect(await updateSamplingAction(id, rawDocument("Hijacked"), expected)).toEqual(invalid);
    }
    expect(await countOf()).toBe(before);
    expect(await getSamplingAction(id)).toMatchObject({ ok: true, data: { name: "Samples" } });
  });

  it("tells when each write happened, as the read does", async () => {
    signInAs(await insertUser(db()));
    const saved = await saveSamplingAction(rawEntry(), currentUser);
    if (!saved.ok) throw new Error("save failed");
    const read = await getSamplingAction(saved.data.id);
    expect(read.ok && read.data.updatedAt).toEqual(saved.data.updatedAt);
    const rewritten = await updateSamplingAction(saved.data.id, rawDocument(), currentUser);
    const again = await getSamplingAction(saved.data.id);
    expect(rewritten.ok && again.ok && again.data.updatedAt).toEqual(rewritten.ok && rewritten.data.updatedAt);
  });

  it("CA07: refuses a visitor and saves nothing", async () => {
    const before = await countOf();
    expect(await saveSamplingAction(rawEntry(), currentUser)).toEqual({ ok: false, reason: "unauthenticated" });
    expect(await countOf()).toBe(before);
  });

  it.each([undefined, {}, { ...rawEntry(), samples: [] }])("CA07: rejects the invalid entry %j", async (raw) => {
    signInAs(await insertUser(db()));
    const before = await countOf();
    expect(await saveSamplingAction(raw, currentUser)).toEqual({ ok: false, reason: "invalid" });
    expect(await countOf()).toBe(before);
  });

  it("CA07: rewrites the user's sampling in place and reads the new document back (CA09)", async () => {
    const userId = await insertUser(db());
    signInAs(userId);
    const { id } = await insertSampling(db(), userId, null);
    const document = { ...rawDocument("Talhão norte"), samples: [rawSample("manual-1", "B1"), rawSample("sample-0", "A1")] };
    expect(await updateSamplingAction(id, document, currentUser)).toEqual({ ok: true, data: { updatedAt: expect.any(Date) } });
    const read = await getSamplingAction(id);
    expect(read).toMatchObject({ ok: true, data: { id, name: "Talhão norte", samples: [{ clientId: "manual-1" }, { clientId: "sample-0" }] } });
    expect(await countOf()).toBeGreaterThan(0);
  });

  it.each(["x", { ...rawDocument(), name: "  " }, { ...rawDocument(), samples: [] }])("CA08: rejects the invalid document %j, keeping the saved one", async (raw) => {
    const userId = await insertUser(db());
    signInAs(userId);
    const { id } = await insertSampling(db(), userId, null);
    expect(await updateSamplingAction(id, raw, currentUser)).toEqual({ ok: false, reason: "invalid" });
    expect(await getSamplingAction(id)).toMatchObject({ ok: true, data: { name: "Samples" } });
  });

  it("CA11: rewriting a deleted sampling answers notFound and does not recreate it", async () => {
    const userId = await insertUser(db());
    signInAs(userId);
    const { id } = await insertSampling(db(), userId, null);
    await deleteSamplingAction(id);
    expect(await updateSamplingAction(id, rawDocument(), currentUser)).toEqual(notFound);
    expect(await db().select().from(sampling).where(eq(sampling.id, id))).toHaveLength(0);
  });

  it("answers a missing or foreign property apart from a missing sampling", async () => {
    const userId = await insertUser(db());
    signInAs(userId);
    const { id } = await insertSampling(db(), userId, null);
    const propertyId = crypto.randomUUID();
    const missing = { ok: false, reason: "propertyNotFound" };
    expect(await updateSamplingAction(id, { ...rawDocument(), propertyId }, currentUser)).toEqual(missing);
    expect(await saveSamplingAction({ ...rawEntry(), propertyId }, currentUser)).toEqual(missing);
  });

  it("answers someone else's, missing and malformed ids the same way", async () => {
    const { id } = await insertSampling(db(), await insertUser(db()), null);
    signInAs(await insertUser(db()));
    for (const target of [id, crypto.randomUUID(), "x' or '1'='1", 7, undefined]) {
      expect(await getSamplingAction(target)).toEqual(notFound);
      expect(await updateSamplingAction(target, rawDocument(), currentUser)).toEqual(notFound);
      expect(await deleteSamplingAction(target)).toEqual(notFound);
    }
    expect(await db().select().from(sampling).where(eq(sampling.id, id))).toHaveLength(1);
  });

  it("CA11: deletes the sampling, then get answers notFound", async () => {
    const userId = await insertUser(db());
    signInAs(userId);
    const { id } = await insertSampling(db(), userId, null);
    expect(await deleteSamplingAction(id)).toEqual({ ok: true, data: undefined });
    expect(await getSamplingAction(id)).toEqual(notFound);
  });

  it("refuses visitors on every action", async () => {
    const { id } = await insertSampling(db(), await insertUser(db()), null);
    const refused = { ok: false, reason: "unauthenticated" };
    expect(await getSamplingAction(id)).toEqual(refused);
    expect(await updateSamplingAction(id, rawDocument(), currentUser)).toEqual(refused);
    expect(await deleteSamplingAction(id)).toEqual(refused);
    expect(await db().select().from(sampling).where(eq(sampling.id, id))).toHaveLength(1);
  });

  it("reports unavailable when the database is down, without throwing", async () => {
    const userId = await insertUser(db());
    const closedDb = await createTestDatabase();
    await closedDb.close();
    signInAs(userId);
    accountState.db = closedDb.db;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const unavailable = { ok: false, reason: "unavailable" };
    expect(await saveSamplingAction(rawEntry(), currentUser)).toEqual(unavailable);
    expect(await getSamplingAction(crypto.randomUUID())).toEqual(unavailable);
    expect(await deleteSamplingAction(crypto.randomUUID())).toEqual(unavailable);
  }, TEST_DATABASE_TIMEOUT_MS);
});
