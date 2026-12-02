import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  insertCsvTemplate,
  insertUser,
  pgErrorCode,
  PG_FOREIGN_KEY_VIOLATION,
  PG_INVALID_TEXT_REPRESENTATION,
  PG_UNIQUE_VIOLATION,
} from "../testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "../testing/test-database";
import { csvTemplate, csvTemplateColumn, user, userRuleBound } from ".";

describe("account preferences constraints", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  it("identifies a current bound by user, rule and position", async () => {
    const userId = await insertUser(db());
    const bound = { userId, ruleId: "phosphorus", position: 0, upperBound: 3 };
    await db().insert(userRuleBound).values([bound, { ...bound, position: 1 }, { ...bound, ruleId: "potassium" }]);
    expect(await pgErrorCode(db().insert(userRuleBound).values(bound))).toBe(PG_UNIQUE_VIOLATION);
  });

  it("rejects a bound of a nonexistent user", async () => {
    const bound = { userId: "missing-user", ruleId: "phosphorus", position: 0, upperBound: 3 };
    expect(await pgErrorCode(db().insert(userRuleBound).values(bound))).toBe(PG_FOREIGN_KEY_VIOLATION);
  });

  it("rejects a template name that differs only in letter case for the same user", async () => {
    const userId = await insertUser(db());
    await insertCsvTemplate(db(), userId, "Lab Soil");
    expect(await pgErrorCode(insertCsvTemplate(db(), userId, "LAB soil"))).toBe(PG_UNIQUE_VIOLATION);
  });

  it("allows the same template name for different users", async () => {
    await insertCsvTemplate(db(), await insertUser(db()), "Shared");
    await expect(insertCsvTemplate(db(), await insertUser(db()), "shared")).resolves.toBeDefined();
  });

  it("rejects a delimiter outside the enum", async () => {
    const values = { userId: await insertUser(db()), name: "Tabs", delimiter: "\t" as never };
    expect(await pgErrorCode(db().insert(csvTemplate).values(values))).toBe(PG_INVALID_TEXT_REPRESENTATION);
  });

  it("maps each element at most once per template", async () => {
    const { id } = await insertCsvTemplate(db(), await insertUser(db()));
    const column = { templateId: id, element: "phosphorus", header: "P", unit: "mg/dm3" };
    await db().insert(csvTemplateColumn).values([column, { ...column, element: "potassium", header: "K" }]);
    const code = await pgErrorCode(db().insert(csvTemplateColumn).values({ ...column, header: "P (mehlich)" }));
    expect(code).toBe(PG_UNIQUE_VIOLATION);
  });

  it("removes the columns when the template is deleted", async () => {
    const { id } = await insertCsvTemplate(db(), await insertUser(db()));
    await db().insert(csvTemplateColumn).values({ templateId: id, element: "clay", header: "Argila", unit: "%" });
    await db().delete(csvTemplate).where(eq(csvTemplate.id, id));
    expect(await db().select().from(csvTemplateColumn).where(eq(csvTemplateColumn.templateId, id))).toEqual([]);
  });

  it("removes bounds, templates and their columns when the user is deleted", async () => {
    const userId = await insertUser(db());
    const { id } = await insertCsvTemplate(db(), userId);
    await db().insert(csvTemplateColumn).values({ templateId: id, element: "clay", header: "Argila", unit: "%" });
    await db().insert(userRuleBound).values({ userId, ruleId: "phosphorus", position: 0, upperBound: 3 });
    await db().delete(user).where(eq(user.id, userId));
    const remaining = await Promise.all([
      db().select().from(userRuleBound).where(eq(userRuleBound.userId, userId)),
      db().select().from(csvTemplate).where(eq(csvTemplate.userId, userId)),
      db().select().from(csvTemplateColumn).where(eq(csvTemplateColumn.templateId, id)),
    ]);
    expect(remaining).toEqual([[], [], []]);
  });
});
