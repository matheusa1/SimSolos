import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { analysis } from "@/server/db/schema";
import { insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import * as actions from "./actions";
import { saveAnalysis } from "./save-analysis";
import { accountState, signIn } from "./testing/account-stub";
import { historyEntry } from "./testing/fixtures";

vi.mock("@/server/account", async () => (await import("./testing/account-stub")).accountModuleStub);

const { deleteAnalysisAction, renameAnalysisAction } = actions;

describe("history server actions", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;
  const rowOf = async (id: string) => (await db().select().from(analysis).where(eq(analysis.id, id)))[0];

  beforeAll(async () => {
    testDb = await createTestDatabase();
    accountState.db = testDb.db;
  }, TEST_DATABASE_TIMEOUT_MS);

  beforeEach(() => {
    accountState.session = { status: "guest" };
  });

  afterAll(() => testDb.close());

  async function ownedAnalysis() {
    const userId = await insertUser(db());
    const { id } = await saveAnalysis(db(), userId, historyEntry());
    return { userId, id };
  }

  it("exposes only actions that take client arguments, never a user id or database", () => {
    expect(Object.keys(actions).sort()).toEqual(["deleteAnalysisAction", "renameAnalysisAction"]);
  });

  it("CA16: renames the signed-in user's analysis", async () => {
    const { userId, id } = await ownedAnalysis();
    signIn(userId);
    expect(await renameAnalysisAction(id, " Talhão ")).toEqual({ ok: true, data: undefined });
    expect((await rowOf(id))?.name).toBe("Talhão");
  });

  it.each([42, "a".repeat(101)])("CA16: rejects the invalid name %j", async (name) => {
    const { userId, id } = await ownedAnalysis();
    signIn(userId);
    expect(await renameAnalysisAction(id, name)).toEqual({ ok: false, reason: "invalid" });
    expect((await rowOf(id))?.name).toBeNull();
  });

  it("CA17: deletes the signed-in user's analysis", async () => {
    const { userId, id } = await ownedAnalysis();
    signIn(userId);
    expect(await deleteAnalysisAction(id)).toEqual({ ok: true, data: undefined });
    expect(await rowOf(id)).toBeUndefined();
  });

  it("CA18: answers someone else's, missing and malformed ids the same way", async () => {
    const { id } = await ownedAnalysis();
    signIn(await insertUser(db()));
    const notFound = { ok: false, reason: "notFound" };
    for (const target of [id, crypto.randomUUID(), "x' or '1'='1", 7, undefined]) {
      expect(await renameAnalysisAction(target, "invasão")).toEqual(notFound);
      expect(await deleteAnalysisAction(target)).toEqual(notFound);
    }
    expect(await rowOf(id)).toMatchObject({ name: null });
  });

  it("CA18: refuses visitors without an account", async () => {
    const { id } = await ownedAnalysis();
    expect(await renameAnalysisAction(id, "x")).toEqual({ ok: false, reason: "unauthenticated" });
    expect(await deleteAnalysisAction(id)).toEqual({ ok: false, reason: "unauthenticated" });
    expect(await rowOf(id)).toBeDefined();
  });
});
