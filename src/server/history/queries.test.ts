import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { insertSampling, insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { HISTORY_PAGE_SIZE } from "./list-analyses";
import { loadHistoryPage, loadSavedAnalysis } from "./queries";
import { saveAnalysis } from "./save-analysis";
import { accountState, signIn } from "./testing/account-stub";
import { entryWithPhosphorus, historyEntry } from "./testing/fixtures";

vi.mock("@/server/account", async () => (await import("./testing/account-stub")).accountModuleStub);

describe("history queries for server components", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
    accountState.db = testDb.db;
  }, TEST_DATABASE_TIMEOUT_MS);

  beforeEach(() => {
    accountState.session = { status: "guest" };
  });

  afterAll(() => testDb.close());

  async function userWithAnalyses(count: number) {
    const userId = await insertUser(db());
    const ids: string[] = [];
    for (let index = 0; index < count; index += 1) ids.push((await saveAnalysis(db(), userId, entryWithPhosphorus(index))).id);
    return { userId, ids };
  }

  it.each([
    ["2", 2],
    [" 2 ", 2],
    [["2"], 1],
    ["abc", 1],
    [undefined, 1],
    ["999", 2],
  ])("CA13: reads the page param %j as page %s", async (raw, expected) => {
    signIn((await userWithAnalyses(HISTORY_PAGE_SIZE + 1)).userId);
    const result = await loadHistoryPage(raw);
    expect(result.ok && result.data.page).toBe(expected);
  });

  it("CA04: lists the user's analyses and samplings together on the page", async () => {
    const { userId, ids } = await userWithAnalyses(1);
    const { id: samplingId } = await insertSampling(db(), userId);
    signIn(userId);
    const result = await loadHistoryPage(undefined);
    const found = result.ok ? result.data.items.map((item) => `${item.kind}:${item.id}`) : [];
    expect([...found].sort()).toEqual([`analysis:${ids[0]}`, `sampling:${samplingId}`].sort());
  });

  it("CA02: gives visitors without an account no history", async () => {
    await userWithAnalyses(1);
    expect(await loadHistoryPage(undefined)).toEqual({ ok: false, reason: "unauthenticated" });
  });

  it("CA14: loads the signed-in user's analysis", async () => {
    const { userId, ids } = await userWithAnalyses(1);
    signIn(userId);
    const result = await loadSavedAnalysis(ids[0]);
    expect(result.ok && result.data.id).toBe(ids[0]);
  });

  it("CA18: answers someone else's, missing and malformed ids the same way", async () => {
    const { ids } = await userWithAnalyses(1);
    signIn(await insertUser(db()));
    for (const id of [ids[0], crypto.randomUUID(), "abc", 1, undefined]) {
      expect(await loadSavedAnalysis(id)).toEqual({ ok: false, reason: "notFound" });
    }
  });

  it("CA18: refuses visitors without an account", async () => {
    const { id } = await saveAnalysis(db(), await insertUser(db()), historyEntry());
    expect(await loadSavedAnalysis(id)).toEqual({ ok: false, reason: "unauthenticated" });
  });
});
