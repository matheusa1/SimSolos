import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { analysis } from "@/server/db/schema";
import { insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import * as actions from "./actions";
import { saveAnalysis } from "./save-analysis";
import { accountState, signIn } from "./testing/account-stub";
import { entryWithPhosphorus, historyEntry } from "./testing/fixtures";

vi.mock("@/server/account", async () => (await import("./testing/account-stub")).accountModuleStub);
vi.mock("@/server/db/client", async () => {
  const { accountState: state } = await import("./testing/account-stub");
  return { getDb: () => state.db };
});

const { deleteAnalysisAction, loadHistoryPageAction, renameAnalysisAction } = actions;
const minutesAfterNoon = (minutes: number) => new Date(Date.UTC(2026, 10, 30, 12, minutes));

describe("history server actions", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;
  const rowOf = async (id: string) => (await db().select().from(analysis).where(eq(analysis.id, id)))[0];

  beforeAll(async () => {
    testDb = await createTestDatabase();
    accountState.db = testDb.db;
  }, TEST_DATABASE_TIMEOUT_MS);

  beforeEach(() => {
    accountState.db = testDb.db;
    accountState.session = { status: "guest" };
  });

  afterAll(() => testDb.close());

  async function ownedAnalysis() {
    const userId = await insertUser(db());
    const { id } = await saveAnalysis(db(), userId, historyEntry());
    return { userId, id };
  }

  it("exposes only actions that take client arguments, never a user id or database", () => {
    expect(Object.keys(actions).sort()).toEqual(["deleteAnalysisAction", "loadHistoryPageAction", "renameAnalysisAction"]);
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

  describe("loadHistoryPageAction (CA03)", () => {
    async function userWithAnalyses(count: number) {
      const userId = await insertUser(db());
      const ids: string[] = [];
      for (let index = 0; index < count; index += 1) {
        const { id } = await saveAnalysis(db(), userId, entryWithPhosphorus(index + 1));
        await db().update(analysis).set({ lastInterpretedAt: minutesAfterNoon(index) }).where(eq(analysis.id, id));
        ids.push(id);
      }
      return { userId, ids };
    }
    const idsOf = (state: Awaited<ReturnType<typeof loadHistoryPageAction>>) =>
      state.kind === "list" ? state.items.map((item) => item.id) : [];

    it("CA03: invites a guest to sign in when the database answers", async () => {
      expect(await loadHistoryPageAction(undefined)).toEqual({ kind: "invite" });
    });

    it("CA03: lists only the signed-in user's analyses, most recent first", async () => {
      const { userId, ids } = await userWithAnalyses(2);
      await saveAnalysis(db(), await insertUser(db()), historyEntry());
      signIn(userId);
      const state = await loadHistoryPageAction(undefined);
      expect(state).toMatchObject({ kind: "list", page: 1, totalPages: 1 });
      expect(idsOf(state)).toEqual([ids[1], ids[0]]);
    });

    it.each(["99", "abc", -3, undefined])("CA03: adjusts the invalid page %j to a valid one", async (rawPage) => {
      const { userId } = await userWithAnalyses(1);
      signIn(userId);
      expect(await loadHistoryPageAction(rawPage)).toMatchObject({ kind: "list", page: 1, totalPages: 1 });
    });

    it("CA03: reports unavailability to a guest when the database is down", async () => {
      const closedDb = await createTestDatabase();
      await closedDb.close();
      accountState.db = closedDb.db;
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      expect(await loadHistoryPageAction(undefined)).toEqual({ kind: "unavailable" });
    }, TEST_DATABASE_TIMEOUT_MS);
  });
});
