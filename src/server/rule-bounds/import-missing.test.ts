import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { userRuleBound } from "@/server/db/schema";
import { insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { importMissing } from "./import-missing";
import { readOverrides, saveRule } from "./repository";

const POTASSIUM = [0.07, 0.15, 0.25, 0.5];
const CALCIUM = [2.5, 4.5];

describe("importMissing", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  it("CA21: copies the browser rules the account does not customize and counts them", async () => {
    const userId = await insertUser(db());
    expect(await importMissing(db(), userId, { potassium: POTASSIUM, calcium: CALCIUM })).toBe(2);
    expect(await readOverrides(db(), userId)).toEqual({ potassium: POTASSIUM, calcium: CALCIUM });
  });

  it("CA21: keeps the account version of a rule it already customizes", async () => {
    const userId = await insertUser(db());
    await saveRule(db(), userId, "calcium", [3, 5]);
    expect(await importMissing(db(), userId, { potassium: POTASSIUM, calcium: CALCIUM })).toBe(1);
    expect(await readOverrides(db(), userId)).toEqual({ potassium: POTASSIUM, calcium: [3, 5] });
  });

  it("is idempotent", async () => {
    const userId = await insertUser(db());
    await importMissing(db(), userId, { calcium: CALCIUM });
    expect(await importMissing(db(), userId, { calcium: CALCIUM })).toBe(0);
    expect(await readOverrides(db(), userId)).toEqual({ calcium: CALCIUM });
  });

  it.each([
    ["not an object", "potassium"],
    ["null", null],
    ["an array", [POTASSIUM]],
  ])("adds nothing when the data is %s", async (_, raw) => {
    const userId = await insertUser(db());
    expect(await importMissing(db(), userId, raw)).toBe(0);
    expect(await readOverrides(db(), userId)).toEqual({});
  });

  it("ignores invalid, default, fixed and unknown entries", async () => {
    const userId = await insertUser(db());
    const raw = {
      potassium: POTASSIUM,
      calcium: [4.5, 2.5],
      magnesium: [0.5, 1],
      carbon: ["9", "15"],
      clay: [10, 20, 30],
      "retired-rule": [1, 2],
    };
    expect(await importMissing(db(), userId, raw)).toBe(1);
    expect(await readOverrides(db(), userId)).toEqual({ potassium: POTASSIUM });
  });

  it("replaces stale rows of a rule the account no longer customizes validly", async () => {
    const userId = await insertUser(db());
    await db().insert(userRuleBound).values({ userId, ruleId: "calcium", position: 0, upperBound: 9 });
    expect(await importMissing(db(), userId, { calcium: CALCIUM })).toBe(1);
    expect(await readOverrides(db(), userId)).toEqual({ calcium: CALCIUM });
  });

  it("CA18: changes only the given account", async () => {
    const [owner, other] = [await insertUser(db()), await insertUser(db())];
    await importMissing(db(), other, { calcium: CALCIUM });
    expect(await readOverrides(db(), owner)).toEqual({});
  });
});
