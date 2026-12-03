import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AccountError } from "@/server/account/with-account";
import { analysis, property } from "@/server/db/schema";
import { insertAnalysis, insertProperty, insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import {
  createProperty,
  deleteProperty,
  findOwnedProperty,
  findOwnedPropertyGeometry,
  listProperties,
} from "./properties-repository";
import type { GeoJsonPolygon, PropertyInput } from "./property-input";

/** About 100 ha near the equator (0.009 degrees per side). */
const square: GeoJsonPolygon = {
  type: "Polygon",
  coordinates: [[[0, 0], [0.009, 0], [0.009, 0.009], [0, 0.009], [0, 0]]],
};

/** A "figure eight" ring: the parser would refuse it, PostGIS does too. */
const bowtie: GeoJsonPolygon = {
  type: "Polygon",
  coordinates: [[[0, 0], [0.01, 0.01], [0.01, 0], [0, 0.01], [0, 0]]],
};

function input(overrides: Partial<PropertyInput> = {}): PropertyInput {
  return { name: "Sítio Boa Vista", municipality: "Ponta Grossa", notes: "Talhão 1", polygon: square, ...overrides };
}

async function expectNotFound(promise: Promise<unknown>) {
  const error = await promise.then(() => null, (caught: unknown) => caught);
  expect(error).toBeInstanceOf(AccountError);
  expect((error as AccountError).reason).toBe("notFound");
}

describe("properties repository", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;
  const names = async (userId: string) => (await listProperties(db(), userId)).map((row) => row.name);
  const countOf = async (userId: string) => (await listProperties(db(), userId)).length;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  it("CA03: creates a property and lists it back without geometry", async () => {
    const userId = await insertUser(db());
    const result = await createProperty(db(), userId, input());
    if (result.status !== "created") throw new Error("expected the property to be created");
    expect(result.property).toMatchObject({ name: "Sítio Boa Vista", municipality: "Ponta Grossa", notes: "Talhão 1" });
    expect(await listProperties(db(), userId)).toEqual([result.property]);
    expect(Object.keys(result.property).sort()).toEqual(["areaHa", "createdAt", "id", "municipality", "name", "notes"]);
  });

  it("CA03: stores null municipality and notes", async () => {
    const userId = await insertUser(db());
    const result = await createProperty(db(), userId, input({ municipality: null, notes: null }));
    expect(result).toMatchObject({ status: "created", property: { municipality: null, notes: null } });
  });

  it("CA06: computes the area in hectares in the database", async () => {
    const result = await createProperty(db(), await insertUser(db()), input());
    if (result.status !== "created") throw new Error("expected the property to be created");
    expect(result.property.areaHa).toBeGreaterThan(98);
    expect(result.property.areaHa).toBeLessThan(102);
  });

  it("CA07: lists only the owner's properties, newest first", async () => {
    const [owner, other] = [await insertUser(db()), await insertUser(db())];
    for (const name of ["First", "Second", "Third"]) await createProperty(db(), owner, input({ name }));
    await createProperty(db(), other, input({ name: "Foreign" }));
    expect(await names(owner)).toEqual(["Third", "Second", "First"]);
  });

  it("CA08: answers name.duplicate for the same name in another case and spacing, storing nothing", async () => {
    const userId = await insertUser(db());
    await createProperty(db(), userId, input({ name: "Sítio Boa Vista" }));
    const result = await createProperty(db(), userId, input({ name: "  SÍTIO boa vista " }));
    expect(result).toEqual({ status: "invalid", fieldErrors: { name: ["name.duplicate"] } });
    expect(await names(userId)).toEqual(["Sítio Boa Vista"]);
  });

  it("CA08: creates exactly one of two concurrent properties with the same name", async () => {
    const userId = await insertUser(db());
    const results = await Promise.all([createProperty(db(), userId, input()), createProperty(db(), userId, input())]);
    expect(results.map((result) => result.status).sort()).toEqual(["created", "invalid"]);
    expect(results.find((result) => result.status === "invalid")).toEqual({
      status: "invalid",
      fieldErrors: { name: ["name.duplicate"] },
    });
    expect(await countOf(userId)).toBe(1);
  });

  it("CA11: allows the same name for different users", async () => {
    const [first, second] = [await insertUser(db()), await insertUser(db())];
    await createProperty(db(), first, input({ name: "Shared" }));
    expect(await createProperty(db(), second, input({ name: "Shared" }))).toMatchObject({ status: "created" });
  });

  it("CA03: answers polygon.invalid for a polygon PostGIS considers invalid, storing nothing", async () => {
    const userId = await insertUser(db());
    const result = await createProperty(db(), userId, input({ polygon: bowtie }));
    expect(result).toEqual({ status: "invalid", fieldErrors: { polygon: ["polygon.invalid"] } });
    expect(await countOf(userId)).toBe(0);
  });

  it("CA10: deletes the owner's property and keeps its analysis without property", async () => {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    const { id } = await insertAnalysis(db(), userId, { propertyId });
    await deleteProperty(db(), userId, propertyId);
    expect(await countOf(userId)).toBe(0);
    const [row] = await db().select().from(analysis).where(eq(analysis.id, id));
    expect(row?.propertyId).toBeNull();
  });

  it("CA10: refuses to delete another user's property as notFound, deleting nothing", async () => {
    const [owner, intruder] = [await insertUser(db()), await insertUser(db())];
    const { id } = await insertProperty(db(), owner);
    await expectNotFound(deleteProperty(db(), intruder, id));
    expect(await db().select().from(property).where(eq(property.id, id))).toHaveLength(1);
  });

  it("CA10: answers notFound for a missing or malformed id", async () => {
    const userId = await insertUser(db());
    await insertProperty(db(), userId);
    await expectNotFound(deleteProperty(db(), userId, "00000000-0000-4000-8000-000000000000"));
    await expectNotFound(deleteProperty(db(), userId, "not-a-uuid"));
    expect(await countOf(userId)).toBe(1);
  });

  it("finds a property only for its owner", async () => {
    const [owner, other] = [await insertUser(db()), await insertUser(db())];
    const { id } = await insertProperty(db(), owner, { name: "Mine" });
    expect(await findOwnedProperty(db(), owner, id)).toEqual({ id, name: "Mine" });
    expect(await findOwnedProperty(db(), other, id)).toBeNull();
    expect(await findOwnedProperty(db(), owner, "not-a-uuid")).toBeNull();
  });

  it("CA14: returns the owner's polygon as GeoJSON with the drawn closed ring", async () => {
    const userId = await insertUser(db());
    const result = await createProperty(db(), userId, input());
    if (result.status !== "created") throw new Error("expected the property to be created");
    expect(await findOwnedPropertyGeometry(db(), userId, result.property.id)).toEqual(square);
  });

  it("CA14: returns no geometry for another user's, missing or malformed id", async () => {
    const [owner, other] = [await insertUser(db()), await insertUser(db())];
    const { id } = await insertProperty(db(), owner);
    expect(await findOwnedPropertyGeometry(db(), other, id)).toBeNull();
    expect(await findOwnedPropertyGeometry(db(), owner, crypto.randomUUID())).toBeNull();
    expect(await findOwnedPropertyGeometry(db(), owner, "abc")).toBeNull();
  });
});
