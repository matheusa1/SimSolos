import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AccountError } from "@/server/account/with-account";
import { insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { readOverrides, saveRule } from "./repository";
import { applyRuleChanges, parseRuleChanges } from "./rule-changes";

const POTASSIUM = [0.07, 0.15, 0.25, 0.5];
const CALCIUM = [2.5, 4.5];

function reasonOf(run: () => unknown): string | undefined {
  try {
    run();
    return undefined;
  } catch (error) {
    return error instanceof AccountError ? error.reason : "unexpected";
  }
}

describe("parseRuleChanges", () => {
  it("accepts saves and restores of editable rules, copying the bounds", () => {
    const bounds = [...CALCIUM];
    const parsed = parseRuleChanges([
      { ruleId: "calcium", kind: "save", bounds },
      { ruleId: "potassium", kind: "restore" },
    ]);
    expect(parsed).toEqual([
      { ruleId: "calcium", kind: "save", bounds: CALCIUM },
      { ruleId: "potassium", kind: "restore" },
    ]);
    const first = parsed[0];
    expect(first?.kind === "save" && first.bounds).not.toBe(bounds);
  });

  it.each([
    ["not a list", { ruleId: "calcium", kind: "restore" }],
    ["an empty list", []],
    ["an unknown kind", [{ ruleId: "calcium", kind: "drop" }]],
    ["invalid bounds", [{ ruleId: "calcium", kind: "save", bounds: [4.5, 2.5] }]],
    ["a rule that cannot be customized", [{ ruleId: "clay", kind: "restore" }]],
    ["the same rule twice", [{ ruleId: "calcium", kind: "restore" }, { ruleId: "calcium", kind: "restore" }]],
    ["a list that is not an object list", [null]],
  ])("rejects %s as invalid", (_label, raw) => {
    expect(reasonOf(() => parseRuleChanges(raw))).toBe("invalid");
  });
});

describe("applyRuleChanges", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  it("CA20: applies every change of a table at once and returns the resulting bounds", async () => {
    const userId = await insertUser(db());
    await saveRule(db(), userId, "potassium", POTASSIUM);
    const changes = [
      { ruleId: "calcium", kind: "save", bounds: CALCIUM },
      { ruleId: "potassium", kind: "restore" },
    ] as const;
    expect(await applyRuleChanges(db(), userId, changes)).toEqual({ calcium: CALCIUM });
    expect(await readOverrides(db(), userId)).toEqual({ calcium: CALCIUM });
  });

  it("treats bounds equal to the default as no customization", async () => {
    const userId = await insertUser(db());
    await saveRule(db(), userId, "calcium", CALCIUM);
    expect(await applyRuleChanges(db(), userId, [{ ruleId: "calcium", kind: "save", bounds: [2, 4] }])).toEqual({});
  });

  it("CA23: a failure in the middle leaves every bound as it was", async () => {
    const userId = await insertUser(db());
    await saveRule(db(), userId, "potassium", POTASSIUM);
    const changes = [
      { ruleId: "potassium", kind: "restore" },
      // Not a number: the insert fails after the restore already ran in the transaction.
      { ruleId: "calcium", kind: "save", bounds: ["x" as unknown as number, 4.5] },
    ] as const;
    await expect(applyRuleChanges(db(), userId, changes)).rejects.toThrow();
    expect(await readOverrides(db(), userId)).toEqual({ potassium: POTASSIUM });
  });

  it("CA18: never touches another account", async () => {
    const userId = await insertUser(db());
    const other = await insertUser(db());
    await saveRule(db(), other, "calcium", CALCIUM);
    await applyRuleChanges(db(), userId, [{ ruleId: "calcium", kind: "restore" }]);
    expect(await readOverrides(db(), other)).toEqual({ calcium: CALCIUM });
  });
});
