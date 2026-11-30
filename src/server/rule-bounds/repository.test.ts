import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { userRuleBound } from "@/server/db/schema";
import { insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { readOverrides, restoreAll, restoreRule, saveRule } from "./repository";

const POTASSIUM = [0.07, 0.15, 0.25, 0.5];
const CALCIUM = [2.5, 4.5];

describe("rule bounds repository", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  async function insertRows(userId: string, ruleId: string, bounds: number[]) {
    const rows = bounds.map((upperBound, position) => ({ userId, ruleId, position, upperBound }));
    await db().insert(userRuleBound).values(rows);
  }

  it("reads no customization for a new account", async () => {
    expect(await readOverrides(db(), await insertUser(db()))).toEqual({});
  });

  it("CA20: saves a rule and reads it back exactly, ordered by position", async () => {
    const userId = await insertUser(db());
    const overrides = await saveRule(db(), userId, "potassium", POTASSIUM);
    expect(overrides).toEqual({ potassium: POTASSIUM });
    expect(await readOverrides(db(), userId)).toEqual({ potassium: POTASSIUM });
  });

  it("replaces the previous bounds of the rule and keeps the other rules", async () => {
    const userId = await insertUser(db());
    await saveRule(db(), userId, "potassium", POTASSIUM);
    await saveRule(db(), userId, "calcium", CALCIUM);
    const next = [0.08, 0.16, 0.3, 0.6];
    expect(await saveRule(db(), userId, "potassium", next)).toEqual({ potassium: next, calcium: CALCIUM });
  });

  it("treats bounds equal to the default as no customization and removes the rows", async () => {
    const userId = await insertUser(db());
    await saveRule(db(), userId, "calcium", CALCIUM);
    expect(await saveRule(db(), userId, "calcium", [2, 4])).toEqual({});
    expect(await db().select().from(userRuleBound).where(eq(userRuleBound.userId, userId))).toEqual([]);
  });

  it("keeps a consistent rule under concurrent saves", async () => {
    const userId = await insertUser(db());
    const candidates = [CALCIUM, [3, 5], [1.5, 3.5]];
    await Promise.all(candidates.map((bounds) => saveRule(db(), userId, "calcium", bounds)));
    const { calcium } = await readOverrides(db(), userId);
    expect(candidates).toContainEqual(calcium);
  });

  it("ignores stored rows that are no longer applicable", async () => {
    const userId = await insertUser(db());
    await insertRows(userId, "potassium", POTASSIUM);
    await insertRows(userId, "calcium", [2.5]);
    await insertRows(userId, "magnesium", [1, 0.5]);
    await insertRows(userId, "clay", [10, 20, 30]);
    await insertRows(userId, "retired-rule", [1, 2]);
    await db().insert(userRuleBound).values([
      { userId, ruleId: "carbon", position: 0, upperBound: 9 },
      { userId, ruleId: "carbon", position: 2, upperBound: 15 },
    ]);
    expect(await readOverrides(db(), userId)).toEqual({ potassium: POTASSIUM });
  });

  it("CA18: reads and changes only the bounds of the given account", async () => {
    const [owner, other] = [await insertUser(db()), await insertUser(db())];
    await saveRule(db(), owner, "calcium", CALCIUM);
    await saveRule(db(), other, "calcium", [3, 5]);
    await restoreAll(db(), other);
    expect(await readOverrides(db(), owner)).toEqual({ calcium: CALCIUM });
  });

  it("CA20: restores a single rule", async () => {
    const userId = await insertUser(db());
    await saveRule(db(), userId, "calcium", CALCIUM);
    await saveRule(db(), userId, "potassium", POTASSIUM);
    expect(await restoreRule(db(), userId, "calcium")).toEqual({ potassium: POTASSIUM });
  });

  it("CA20: restores all rules", async () => {
    const userId = await insertUser(db());
    await saveRule(db(), userId, "calcium", CALCIUM);
    await saveRule(db(), userId, "potassium", POTASSIUM);
    expect(await restoreAll(db(), userId)).toEqual({});
    expect(await readOverrides(db(), userId)).toEqual({});
  });
});
