import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { analysis } from "@/server/db/schema";
import { insertProperty, insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { accountState, signIn } from "@/server/history/testing/account-stub";
import { rawConfig, rawInput, rawOverrides } from "@/server/history/testing/fixtures";
import * as actions from "./actions";

vi.mock("@/server/account", async () => (await import("@/server/history/testing/account-stub")).accountModuleStub);

const { interpretAnalysisAction } = actions;

describe("interpretAnalysisAction", () => {
  let testDb: TestDatabase;

  beforeAll(async () => {
    testDb = await createTestDatabase();
    accountState.db = testDb.db;
  }, TEST_DATABASE_TIMEOUT_MS);

  beforeEach(() => {
    accountState.session = { status: "guest" };
  });

  afterAll(() => testDb.close());

  it("exposes only the interpretation action", () => {
    expect(Object.keys(actions)).toEqual(["interpretAnalysisAction"]);
  });

  it("CA10: saves the interpretation of a registered user with the sample label", async () => {
    const userId = await insertUser(testDb.db);
    signIn(userId);
    const response = await interpretAnalysisAction(rawInput, rawConfig, rawOverrides, "Talhão 3");
    expect(response).toMatchObject({ ok: true, history: "saved" });
    const rows = await testDb.db.select().from(analysis).where(eq(analysis.userId, userId));
    expect(rows.map((row) => row.sampleLabel)).toEqual(["Talhão 3"]);
  });

  it("CA16: links the saved analysis to the property chosen in the options", async () => {
    const userId = await insertUser(testDb.db);
    signIn(userId);
    const { id: propertyId } = await insertProperty(testDb.db, userId);
    const response = await interpretAnalysisAction(rawInput, rawConfig, {}, null, { propertyId });
    expect(response).toMatchObject({ ok: true, history: "saved" });
    const rows = await testDb.db.select().from(analysis).where(eq(analysis.userId, userId));
    expect(rows.map((row) => row.propertyId)).toEqual([propertyId]);
  });

  it("CA09: saves the plot position given in the options", async () => {
    const userId = await insertUser(testDb.db);
    signIn(userId);
    const { id: propertyId } = await insertProperty(testDb.db, userId);
    const response = await interpretAnalysisAction(rawInput, rawConfig, {}, "T1", { propertyId, location: { lng: 0.004, lat: 0.005 } });
    expect(response).toMatchObject({ ok: true, history: "saved" });
    const rows = await testDb.db.select().from(analysis).where(eq(analysis.userId, userId));
    expect(rows.map((row) => row.location !== null)).toEqual([true]);
  });

  it("CA10: returns the interpretation but saves nothing for a position outside the property", async () => {
    const userId = await insertUser(testDb.db);
    signIn(userId);
    const { id: propertyId } = await insertProperty(testDb.db, userId);
    const response = await interpretAnalysisAction(rawInput, rawConfig, {}, "T1", { propertyId, location: { lng: 1, lat: 1 } });
    expect(response).toMatchObject({ ok: true, history: "failed" });
    expect(await testDb.db.select().from(analysis).where(eq(analysis.userId, userId))).toHaveLength(0);
  });

  it("CA02: interprets for a guest without saving", async () => {
    const response = await interpretAnalysisAction(rawInput, rawConfig);
    expect(response).toMatchObject({ ok: true, history: "skipped" });
  });

  it("CA23: interprets without saving when the client could not load the account customizations", async () => {
    const userId = await insertUser(testDb.db);
    signIn(userId);
    const response = await interpretAnalysisAction(rawInput, rawConfig, {}, null, { skipHistory: true });
    expect(response).toMatchObject({ ok: true, history: "failed" });
    expect(await testDb.db.select().from(analysis).where(eq(analysis.userId, userId))).toHaveLength(0);
  });

  it("CA18: does not save under an account other than the one the bounds were prepared for", async () => {
    const userId = await insertUser(testDb.db);
    signIn(userId);
    const response = await interpretAnalysisAction(rawInput, rawConfig, {}, null, { skipHistory: false, expectedUserId: "other" });
    expect(response).toMatchObject({ ok: true, history: "failed" });
    expect(await testDb.db.select().from(analysis).where(eq(analysis.userId, userId))).toHaveLength(0);
  });

  it("CA23: interprets and reports failed when the database is unavailable", async () => {
    signIn("someone");
    accountState.db = null;
    const response = await interpretAnalysisAction(rawInput, rawConfig);
    accountState.db = testDb.db;
    expect(response).toMatchObject({ ok: true, history: "failed" });
  });
});
