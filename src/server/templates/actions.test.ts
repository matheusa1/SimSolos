import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUserResult } from "@/server/auth/session-user";
import { insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";

const state = vi.hoisted(() => ({
  session: { status: "guest" } as SessionUserResult,
  db: undefined as unknown,
}));

vi.mock("@/server/account", async () => {
  const { AccountError, assertExpectedUser, createAccountRunner } = await import("@/server/account/with-account");
  const withAccount = createAccountRunner({
    getSessionUser: async () => state.session,
    getDb: () => state.db as never,
    logger: { error: () => undefined },
  });
  return { AccountError, assertExpectedUser, withAccount };
});

const { importCsvTemplatesAction, listCsvTemplatesAction, removeCsvTemplateAction, saveCsvTemplateAction } =
  await import("./actions");

const mapping = { delimiter: ";", columns: { clayPercent: { header: "Argila", unit: "percent" } } };

describe("csv template actions", () => {
  let testDb: TestDatabase;

  beforeAll(async () => {
    testDb = await createTestDatabase();
    state.db = testDb.db;
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  async function signIn(): Promise<string> {
    const id = await insertUser(testDb.db);
    state.session = { status: "registered", user: { id, name: "Ana", email: `${id}@example.com` } };
    return id;
  }

  beforeEach(() => {
    state.session = { status: "guest" };
  });

  it("CA18: refuses every operation without a registered session", async () => {
    const unauthenticated = { ok: false, reason: "unauthenticated" };
    expect(await listCsvTemplatesAction()).toEqual(unauthenticated);
    expect(await saveCsvTemplateAction({ name: "Lab", mapping })).toEqual(unauthenticated);
    expect(await removeCsvTemplateAction("Lab")).toEqual(unauthenticated);
    expect(await importCsvTemplatesAction([], "someone")).toEqual(unauthenticated);
  });

  it("CA19: saves, lists and removes the templates of the session user", async () => {
    await signIn();
    expect(await saveCsvTemplateAction({ name: " Lab ", mapping })).toEqual({ ok: true, data: "saved" });
    expect(await saveCsvTemplateAction({ name: "LAB", mapping })).toEqual({ ok: true, data: "exists" });
    expect(await listCsvTemplatesAction()).toEqual({ ok: true, data: [{ name: "Lab", mapping }] });
    expect(await removeCsvTemplateAction("lab")).toEqual({ ok: true, data: undefined });
    expect(await listCsvTemplatesAction()).toEqual({ ok: true, data: [] });
  });

  it("CA18: takes the owner from the session, ignoring any user id in the payload", async () => {
    const other = await insertUser(testDb.db);
    await signIn();
    await saveCsvTemplateAction({ name: "Lab", mapping, userId: other });
    state.session = { status: "registered", user: { id: other, name: "Bia", email: `${other}@example.com` } };
    expect(await listCsvTemplatesAction()).toEqual({ ok: true, data: [] });
  });

  it("CA21: imports the browser templates missing from the account", async () => {
    const userId = await signIn();
    await saveCsvTemplateAction({ name: "Lab", mapping });
    const result = await importCsvTemplatesAction([{ name: "lab", mapping }, { name: "Other", mapping }], userId);
    expect(result).toEqual({ ok: true, data: 1 });
  });

  it.each([["another account", "another-user"], ["no account", undefined], ["a non-text value", 42]])(
    "CA18/CA21: copies nothing when the import was asked for %s",
    async (_case, expectedUserId) => {
      await signIn();
      const result = await importCsvTemplatesAction([{ name: "Other", mapping }], expectedUserId);
      expect(result).toEqual({ ok: false, reason: "invalid" });
      expect(await listCsvTemplatesAction()).toEqual({ ok: true, data: [] });
    },
  );

  it.each([
    ["save", () => saveCsvTemplateAction({ name: "Lab", mapping: {} })],
    ["remove", () => removeCsvTemplateAction(42)],
    ["import", (userId: string) => importCsvTemplatesAction("junk", userId)],
  ])("answers invalid for a malformed %s payload", async (_case, run) => {
    const userId = await signIn();
    expect(await run(userId)).toEqual({ ok: false, reason: "invalid" });
  });
});
