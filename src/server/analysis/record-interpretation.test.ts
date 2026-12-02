import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createAccountRunner, type AccountRunner } from "@/server/account/with-account";
import type { SessionUserResult } from "@/server/auth/session-user";
import { analysis } from "@/server/db/schema";
import { insertProperty, insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { saveAnalysis } from "@/server/history";
import { rawConfig, rawEntry, rawInput } from "@/server/history/testing/fixtures";
import {
  createInterpretationRecorder,
  HISTORY_SAVE_TIMEOUT_MS,
  type InterpretationDependencies,
} from "./record-interpretation";

const silent = { error: () => undefined };
const never = () => new Promise<never>(() => undefined);
const SHORT_TIMEOUT_MS = 20;

describe("createInterpretationRecorder", () => {
  let testDb: TestDatabase;
  const rowsOf = (userId: string) => testDb.db.select().from(analysis).where(eq(analysis.userId, userId));

  function runnerFor(session: SessionUserResult): AccountRunner {
    return createAccountRunner({ getSessionUser: async () => session, getDb: () => testDb.db, logger: silent });
  }

  function recorder(session: SessionUserResult, changes: Partial<InterpretationDependencies> = {}) {
    return createInterpretationRecorder({ runForAccount: runnerFor(session), save: saveAnalysis, logger: silent, ...changes });
  }

  async function registered() {
    const userId = await insertUser(testDb.db);
    const session: SessionUserResult = { status: "registered", user: { id: userId, name: "Ana", email: "a@x.local" } };
    return { userId, session };
  }

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  it("CA10: saves a successful interpretation for the session user with the sample label", async () => {
    const { userId, session } = await registered();
    const response = await recorder(session)(rawEntry);
    expect(response).toMatchObject({ ok: true, history: "saved" });
    const rows = await rowsOf(userId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ sampleLabel: "Amostra 1", phosphorusMgDm3: 8 });
  });

  it("CA10: saves a manual entry without a sample label", async () => {
    const { userId, session } = await registered();
    await recorder(session)({ input: rawInput, config: rawConfig });
    expect((await rowsOf(userId))[0]?.sampleLabel).toBeNull();
  });

  it("CA10: returns the field errors and saves nothing when the interpretation is invalid", async () => {
    const { userId, session } = await registered();
    const runForAccount = vi.fn(runnerFor(session));
    const response = await recorder(session, { runForAccount: runForAccount as AccountRunner })({ ...rawEntry, input: { ...rawInput, phosphorus: "x" } });
    expect(response.ok).toBe(false);
    expect(response).not.toHaveProperty("history");
    expect(runForAccount).not.toHaveBeenCalled();
    expect(await rowsOf(userId)).toHaveLength(0);
  });

  it("CA02: skips the history for a guest or anonymous user", async () => {
    const save = vi.fn(saveAnalysis);
    const response = await recorder({ status: "guest" }, { save })(rawEntry);
    expect(response).toMatchObject({ ok: true, history: "skipped" });
    expect(save).not.toHaveBeenCalled();
  });

  it("CA12: still returns the result and reports failed when the save fails", async () => {
    const { session } = await registered();
    const save = vi.fn().mockRejectedValue(new Error("insert failed"));
    const response = await recorder(session, { save })(rawEntry);
    expect(response.ok && response.result.soil).toBeTruthy();
    expect(response).toMatchObject({ ok: true, history: "failed" });
  });

  it("CA23: reports failed when the session cannot be checked", async () => {
    const response = await recorder({ status: "unavailable" })(rawEntry);
    expect(response).toMatchObject({ ok: true, history: "failed" });
  });

  it("CA23: never throws when the account runner itself fails", async () => {
    const runForAccount = vi.fn().mockRejectedValue(new Error("boom")) as unknown as AccountRunner;
    const logger = { error: vi.fn() };
    const response = await recorder({ status: "guest" }, { runForAccount, logger })(rawEntry);
    expect(response).toMatchObject({ ok: true, history: "failed" });
    expect(logger.error).toHaveBeenCalledWith(expect.not.stringContaining("boom"));
  });

  it("trims the sample label and truncates it to the limit instead of failing", async () => {
    const { userId, session } = await registered();
    const response = await recorder(session)({ ...rawEntry, sampleLabel: `  ${"a".repeat(250)}  ` });
    expect(response).toMatchObject({ ok: true, history: "saved" });
    expect((await rowsOf(userId))[0]?.sampleLabel).toBe("a".repeat(200));
  });

  it("ignores a sample label that is not text", async () => {
    const { userId, session } = await registered();
    const response = await recorder(session)({ ...rawEntry, sampleLabel: 42 });
    expect(response).toMatchObject({ ok: true, history: "saved" });
    expect((await rowsOf(userId))[0]?.sampleLabel).toBeNull();
  });

  it("CA23: does not save and reports failed when the client asks to skip the history", async () => {
    const { userId, session } = await registered();
    const runForAccount = vi.fn(runnerFor(session));
    const response = await recorder(session, { runForAccount: runForAccount as AccountRunner })({ ...rawEntry, skipHistory: true });
    expect(response).toMatchObject({ ok: true, history: "failed" });
    expect(runForAccount).not.toHaveBeenCalled();
    expect(await rowsOf(userId)).toHaveLength(0);
  });

  it.each([false, "true", 1, null])("saves when the skip flag is not exactly true (%s)", async (skipHistory) => {
    const { userId, session } = await registered();
    const response = await recorder(session)({ ...rawEntry, skipHistory });
    expect(response).toMatchObject({ ok: true, history: "saved" });
    expect(await rowsOf(userId)).toHaveLength(1);
  });

  it("CA18: saves when the bounds were prepared for the session user", async () => {
    const { userId, session } = await registered();
    const response = await recorder(session)({ ...rawEntry, expectedUserId: userId });
    expect(response).toMatchObject({ ok: true, history: "saved" });
    expect(await rowsOf(userId)).toHaveLength(1);
  });

  it.each([
    ["another account (switched in another tab)", "someone-else"],
    ["this browser, while an account is now signed in", null],
    ["something that is not an id", 5],
  ])("CA18/CA23: does not save bounds prepared for %s and reports failed", async (_label, expectedUserId) => {
    const { userId, session } = await registered();
    const save = vi.fn(saveAnalysis);
    const response = await recorder(session, { save })({ ...rawEntry, expectedUserId });
    expect(response).toMatchObject({ ok: true, history: "failed" });
    expect(save).not.toHaveBeenCalled();
    expect(await rowsOf(userId)).toHaveLength(0);
  });

  it("CA02: browser bounds of a guest are still skipped", async () => {
    const response = await recorder({ status: "guest" })({ ...rawEntry, expectedUserId: null });
    expect(response).toMatchObject({ ok: true, history: "skipped" });
  });

  it("CA23: keeps the history wait short", () => {
    expect(HISTORY_SAVE_TIMEOUT_MS).toBeLessThanOrEqual(5000);
  });

  it("CA12: returns the result as failed when the save never finishes", async () => {
    const { session } = await registered();
    const logger = { error: vi.fn() };
    const save = vi.fn(never);
    const response = await recorder(session, { save, logger, timeoutMs: SHORT_TIMEOUT_MS })(rawEntry);
    expect(response).toMatchObject({ ok: true, history: "failed" });
    expect(logger.error).toHaveBeenCalledWith(expect.stringContaining("timed out"));
  });

  it("CA23: returns the result as failed when the session lookup never finishes", async () => {
    const runForAccount = createAccountRunner({ getSessionUser: never, getDb: () => testDb.db, logger: silent });
    const response = await recorder({ status: "guest" }, { runForAccount, timeoutMs: SHORT_TIMEOUT_MS })(rawEntry);
    expect(response).toMatchObject({ ok: true, history: "failed" });
  });

  it("CA12: a save that fails after the time limit is not an unhandled rejection", async () => {
    const { session } = await registered();
    const late = () => new Promise<never>((_, reject) => setTimeout(() => reject(new Error("late")), SHORT_TIMEOUT_MS * 2));
    const response = await recorder(session, { save: late, timeoutMs: SHORT_TIMEOUT_MS })(rawEntry);
    await new Promise((resolve) => setTimeout(resolve, SHORT_TIMEOUT_MS * 3));
    expect(response).toMatchObject({ ok: true, history: "failed" });
  });

  it("CA16: links the saved analysis to the user's property", async () => {
    const { userId, session } = await registered();
    const { id: propertyId } = await insertProperty(testDb.db, userId);
    const response = await recorder(session)({ ...rawEntry, propertyId });
    expect(response).toMatchObject({ ok: true, history: "saved" });
    expect((await rowsOf(userId))[0]?.propertyId).toBe(propertyId);
  });

  it.each([
    ["another account's property", async () => (await insertProperty(testDb.db, await insertUser(testDb.db))).id],
    ["a nonexistent property", async () => crypto.randomUUID()],
    ["a malformed property id", async () => "not-a-uuid"],
  ])("CA11: still returns the result but saves nothing for %s", async (_case, propertyIdOf) => {
    const { userId, session } = await registered();
    const response = await recorder(session)({ ...rawEntry, propertyId: await propertyIdOf() });
    expect(response.ok && response.result.soil).toBeTruthy();
    expect(response).toMatchObject({ ok: true, history: "failed" });
    expect(await rowsOf(userId)).toHaveLength(0);
  });

  it("CA09: saves the plot position with the analysis linked to the user's property", async () => {
    const { userId, session } = await registered();
    const { id: propertyId } = await insertProperty(testDb.db, userId);
    const response = await recorder(session)({ ...rawEntry, propertyId, location: { lng: 0.004, lat: 0.005 } });
    expect(response).toMatchObject({ ok: true, history: "saved" });
    expect(await rowsOf(userId)).toHaveLength(1);
    expect((await rowsOf(userId))[0]?.location).not.toBeNull();
  });

  it.each([
    ["a point outside the property", { lng: 0.02, lat: 0.004 }, true],
    ["a point without a linked property", { lng: 0.004, lat: 0.005 }, false],
    ["text coordinates", { lng: "abc", lat: 0.005 }, true],
    ["latitude 91", { lng: 0.004, lat: 91 }, true],
  ])("CA10: still returns the result but saves nothing for %s", async (_case, location, linked) => {
    const { userId, session } = await registered();
    const propertyId = linked ? (await insertProperty(testDb.db, userId)).id : undefined;
    const response = await recorder(session)({ ...rawEntry, propertyId, location });
    expect(response.ok && response.result.soil).toBeTruthy();
    expect(response).toMatchObject({ ok: true, history: "failed" });
    expect(await rowsOf(userId)).toHaveLength(0);
  });
});
