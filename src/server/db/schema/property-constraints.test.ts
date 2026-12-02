import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  insertAnalysis,
  insertProperty,
  insertUser,
  pgErrorCode,
  PG_INVALID_PARAMETER_VALUE,
  PG_UNIQUE_VIOLATION,
  propertyValues,
} from "../testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "../testing/test-database";
import { analysis, property, user } from ".";

describe("property constraints", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  it("CA08: rejects a second property with the same name ignoring case for the same user", async () => {
    const userId = await insertUser(db());
    await insertProperty(db(), userId, { name: "Sítio Boa Vista" });
    const code = await pgErrorCode(db().insert(property).values(propertyValues(userId, { name: "SÍTIO boa vista" })));
    expect(code).toBe(PG_UNIQUE_VIOLATION);
  });

  it("CA11: allows the same name for different users", async () => {
    const [first, second] = [await insertUser(db()), await insertUser(db())];
    await insertProperty(db(), first, { name: "Shared" });
    await expect(insertProperty(db(), second, { name: "Shared" })).resolves.toBeDefined();
  });

  it("removes the properties of a deleted user", async () => {
    const userId = await insertUser(db());
    await insertProperty(db(), userId);
    await db().delete(user).where(eq(user.id, userId));
    expect(await db().select().from(property).where(eq(property.userId, userId))).toEqual([]);
  });

  it("CA10: keeps the analysis without property when the property is deleted", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    const { id } = await insertAnalysis(db(), userId, { propertyId });
    await db().delete(property).where(eq(property.id, propertyId));
    const [row] = await db().select().from(analysis).where(eq(analysis.id, id));
    expect(row?.propertyId).toBeNull();
  });

  it("stores a valid polygon as geography", async () => {
    const { id } = await insertProperty(db(), await insertUser(db()));
    const result = await db().execute<{ type: string }>(
      sql`select GeometryType(geom::geometry) as type from property where id = ${id}`,
    );
    expect(result.rows[0]?.type).toBe("POLYGON");
  });

  it("rejects a geometry that is not a polygon", async () => {
    const values = propertyValues(await insertUser(db()), { wkt: "POINT(0 0)" });
    expect(await pgErrorCode(db().insert(property).values(values))).toBe(PG_INVALID_PARAMETER_VALUE);
  });

  it("round-trips the area in hectares as the same JS number", async () => {
    const { id } = await insertProperty(db(), await insertUser(db()), { areaHa: 99.8765432 });
    const [row] = await db().select().from(property).where(eq(property.id, id));
    expect(row?.areaHa).toBe(99.8765432);
  });

  it("indexes the geometry with GIST and the list by user and most recent", async () => {
    const result = await db().execute<{ indexdef: string }>(
      sql`select indexdef from pg_indexes where tablename = 'property' order by indexname`,
    );
    const definitions = result.rows.map((row) => row.indexdef).join("\n");
    expect(definitions).toContain("USING gist (geom)");
    expect(definitions).toContain("(user_id, created_at DESC)");
  });
});
