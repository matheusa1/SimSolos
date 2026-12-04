import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AccountError } from "@/server/account/with-account";
import { insertProperty, insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { assertPlaceableLocations, parseLocation } from "./location";

describe("parseLocation", () => {
  it("CA09: accepts a point within the WGS 84 ranges", () => {
    expect(parseLocation({ lng: -51.2, lat: -23.4 })).toEqual({ ok: true, location: { lng: -51.2, lat: -23.4 } });
  });

  it.each([
    [-180, -90],
    [180, 90],
  ])("CA10: accepts the range limits (%s, %s)", (lng, lat) => {
    expect(parseLocation({ lng, lat })).toEqual({ ok: true, location: { lng, lat } });
  });

  it.each([undefined, null])("CA09: an absent position (%s) is no location", (raw) => {
    expect(parseLocation(raw)).toEqual({ ok: true, location: null });
  });

  it.each([
    ["latitude 91", { lng: 0, lat: 91 }],
    ["longitude -181", { lng: -181, lat: 0 }],
    ["text coordinates", { lng: "abc", lat: 0 }],
    ["numeric text", { lng: "10", lat: "20" }],
    ["NaN", { lng: Number.NaN, lat: 0 }],
    ["Infinity", { lng: 0, lat: Number.POSITIVE_INFINITY }],
    ["a missing latitude", { lng: 0 }],
    ["a non-object", "10,20"],
  ])("CA10: rejects %s", (_case, raw) => {
    expect(parseLocation(raw)).toEqual({ ok: false });
  });
});

describe("assertPlaceableLocations", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  /** The fixture property is the square from (0 0) to (0.009 0.009). */
  const INSIDE = { lng: 0.004, lat: 0.005 };
  const OUTSIDE = { lng: 0.02, lat: 0.02 };

  async function ownerWithProperty() {
    const userId = await insertUser(db());
    const { id: propertyId } = await insertProperty(db(), userId);
    return { userId, propertyId };
  }

  const insideGrid = (count: number) => Array.from({ length: count }, (_, i) => ({ lng: 0.0001 * (i + 1), lat: 0.008 - 0.0001 * i }));

  it("CA03: accepts no positions at all, even without a property", async () => {
    const userId = await insertUser(db());
    await expect(assertPlaceableLocations(db(), userId, null, [null, null])).resolves.toBeUndefined();
    await expect(assertPlaceableLocations(db(), userId, null, [])).resolves.toBeUndefined();
  });

  it("CA03: accepts about 50 positions inside the user's property, the border included", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    const locations = [...insideGrid(48), null, { lng: 0, lat: 0.009 }];
    await expect(assertPlaceableLocations(db(), userId, propertyId, locations)).resolves.toBeUndefined();
  });

  it("CA03: refuses all when one position among many lies outside", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    const locations = [...insideGrid(20), OUTSIDE, ...insideGrid(5)];
    await expect(assertPlaceableLocations(db(), userId, propertyId, locations)).rejects.toEqual(new AccountError("invalid"));
  });

  it("CA03: refuses a position without a linked property", async () => {
    const userId = await insertUser(db());
    await expect(assertPlaceableLocations(db(), userId, null, [null, INSIDE])).rejects.toEqual(new AccountError("invalid"));
  });

  it("CA03: refuses positions in another user's property", async () => {
    const { propertyId } = await ownerWithProperty();
    const intruder = await insertUser(db());
    await expect(assertPlaceableLocations(db(), intruder, propertyId, [INSIDE])).rejects.toEqual(new AccountError("invalid"));
  });

  it("CA10: refuses coordinates out of the WGS 84 ranges", async () => {
    const { userId, propertyId } = await ownerWithProperty();
    await expect(assertPlaceableLocations(db(), userId, propertyId, [INSIDE, { lng: 0, lat: 200 }])).rejects.toEqual(new AccountError("invalid"));
  });
});
