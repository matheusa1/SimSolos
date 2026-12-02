import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import {
  getRuleBoundsAction,
  importRuleBoundsAction,
  restoreAllRuleBoundsAction,
  restoreRuleBoundsAction,
  saveRuleBoundsAction,
  saveRuleTableAction,
} from "./actions";
import { readOverrides, saveRule } from "./repository";

const harness = vi.hoisted(() => ({
  session: { status: "guest" } as unknown,
  db: undefined as unknown,
}));

vi.mock("@/server/account", async () => {
  const { AccountError, assertExpectedUser, createAccountRunner } = await import("@/server/account/with-account");
  const withAccount = createAccountRunner({
    getSessionUser: async () => harness.session as never,
    getDb: () => harness.db as never,
    logger: { error: () => {} },
  });
  return { AccountError, assertExpectedUser, withAccount };
});

const CALCIUM = [2.5, 4.5];
const POTASSIUM = [0.07, 0.15, 0.25, 0.5];

describe("rule bounds actions", () => {
  let testDb: TestDatabase;
  let userId: string;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
    harness.db = testDb.db;
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  beforeEach(async () => {
    userId = await insertUser(db());
    harness.session = { status: "registered", user: { id: userId, name: "Ana", email: "ana@teste.local" } };
  });

  it("CA20: saves a rule for the session account and returns the resulting overrides", async () => {
    expect(await saveRuleBoundsAction("calcium", CALCIUM)).toEqual({ ok: true, data: { calcium: CALCIUM } });
    expect(await getRuleBoundsAction()).toEqual({ ok: true, data: { calcium: CALCIUM } });
  });

  it("rejects invalid bounds without storing them", async () => {
    expect(await saveRuleBoundsAction("calcium", [4.5, 2.5])).toEqual({ ok: false, reason: "invalid" });
    expect(await saveRuleBoundsAction("clay", [10, 20, 30])).toEqual({ ok: false, reason: "invalid" });
    expect(await readOverrides(db(), userId)).toEqual({});
  });

  it("CA20: restores one rule and all rules", async () => {
    await saveRule(db(), userId, "calcium", CALCIUM);
    await saveRule(db(), userId, "potassium", POTASSIUM);
    expect(await restoreRuleBoundsAction("calcium")).toEqual({ ok: true, data: { potassium: POTASSIUM } });
    expect(await restoreRuleBoundsAction(null)).toEqual({ ok: false, reason: "invalid" });
    expect(await restoreAllRuleBoundsAction()).toEqual({ ok: true, data: {} });
  });

  it("CA20: saves a whole table at once and returns the resulting overrides", async () => {
    await saveRule(db(), userId, "potassium", POTASSIUM);
    const changes = [
      { ruleId: "calcium", kind: "save", bounds: CALCIUM },
      { ruleId: "potassium", kind: "restore" },
    ];
    expect(await saveRuleTableAction(changes)).toEqual({ ok: true, data: { calcium: CALCIUM } });
  });

  it("CA23: one invalid change rejects the whole table, storing nothing", async () => {
    const changes = [
      { ruleId: "calcium", kind: "save", bounds: CALCIUM },
      { ruleId: "potassium", kind: "save", bounds: [0.5, 0.1] },
    ];
    expect(await saveRuleTableAction(changes)).toEqual({ ok: false, reason: "invalid" });
    expect(await saveRuleTableAction("calcium")).toEqual({ ok: false, reason: "invalid" });
    expect(await readOverrides(db(), userId)).toEqual({});
  });

  it("CA21: imports the missing browser rules and returns the count with the overrides", async () => {
    await saveRule(db(), userId, "calcium", [3, 5]);
    const result = await importRuleBoundsAction({ calcium: CALCIUM, potassium: POTASSIUM, magnesium: "bad" }, userId);
    expect(result).toEqual({ ok: true, data: { added: 1, overrides: { calcium: [3, 5], potassium: POTASSIUM } } });
  });

  it.each([["another account", "another-user"], ["no account", undefined]])(
    "CA18/CA21: copies nothing when the import was asked for %s",
    async (_case, expectedUserId) => {
      expect(await importRuleBoundsAction({ potassium: POTASSIUM }, expectedUserId)).toEqual({ ok: false, reason: "invalid" });
      expect(await readOverrides(db(), userId)).toEqual({});
    },
  );

  it("CA18: never touches another account's bounds", async () => {
    const other = await insertUser(db());
    await saveRule(db(), other, "calcium", CALCIUM);
    expect(await getRuleBoundsAction()).toEqual({ ok: true, data: {} });
    await restoreAllRuleBoundsAction();
    expect(await readOverrides(db(), other)).toEqual({ calcium: CALCIUM });
  });

  it.each([
    ["guest", "unauthenticated"],
    ["unavailable", "unavailable"],
  ])("CA18: a %s session can neither read nor change bounds", async (status, reason) => {
    await saveRule(db(), userId, "calcium", CALCIUM);
    harness.session = { status };
    expect(await getRuleBoundsAction()).toEqual({ ok: false, reason });
    expect(await restoreAllRuleBoundsAction()).toEqual({ ok: false, reason });
    expect(await saveRuleTableAction([{ ruleId: "calcium", kind: "restore" }])).toEqual({ ok: false, reason });
    expect(await importRuleBoundsAction({ potassium: POTASSIUM }, userId)).toEqual({ ok: false, reason });
    expect(await readOverrides(db(), userId)).toEqual({ calcium: CALCIUM });
  });
});
