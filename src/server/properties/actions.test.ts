import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUserResult } from "@/server/auth/session-user";
import { insertUser } from "@/server/db/testing/fixtures";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import type { GeoJsonPolygon } from "./property-input";

const state = vi.hoisted(() => ({
  session: { status: "guest" } as SessionUserResult,
  db: undefined as unknown,
  logged: [] as string[],
}));

vi.mock("@/server/account", async () => {
  const { AccountError, assertExpectedUser, createAccountRunner } = await import("@/server/account/with-account");
  const withAccount = createAccountRunner({
    getSessionUser: async () => state.session,
    getDb: () => state.db as never,
    logger: { error: (message: string) => void state.logged.push(message) },
  });
  return { AccountError, assertExpectedUser, withAccount };
});

const actions = await import("./actions");
const { createPropertyAction, deletePropertyAction, getPropertyGeometryAction, listPropertiesAction, listPropertyMapItemsAction } =
  actions;

/** About 100 ha near the equator. */
const square: GeoJsonPolygon = {
  type: "Polygon",
  coordinates: [[[0, 0], [0.009, 0], [0.009, 0.009], [0, 0.009], [0, 0]]],
};

const validPayload = (overrides: Record<string, unknown> = {}) => ({
  name: "Sítio Boa Vista",
  municipality: "Ponta Grossa",
  notes: null,
  polygon: square,
  ...overrides,
});

const unauthenticated = { ok: false, reason: "unauthenticated" };

describe("property server actions", () => {
  let testDb: TestDatabase;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  beforeEach(() => {
    state.db = testDb.db;
    state.session = { status: "guest" };
    state.logged = [];
  });

  function signInAs(id: string): string {
    state.session = { status: "registered", user: { id, name: "Ana", email: `${id}@example.com` } };
    return id;
  }

  const signIn = async () => signInAs(await insertUser(testDb.db));

  async function namesOf(userId: string): Promise<string[]> {
    signInAs(userId);
    const result = await listPropertiesAction();
    if (!result.ok) throw new Error(`expected the list, got ${result.reason}`);
    return result.data.map((row) => row.name);
  }

  it("exposes only actions that take client arguments, never a user id or database", () => {
    expect(Object.keys(actions).sort()).toEqual([
      "createPropertyAction",
      "deletePropertyAction",
      "getPropertyGeometryAction",
      "listPropertiesAction",
      "listPropertyMapItemsAction",
    ]);
  });

  it("CA17: refuses a guest or anonymous visitor without touching the database", async () => {
    state.db = new Proxy({}, { get: () => { throw new Error("database touched"); } });
    expect(await listPropertiesAction()).toEqual(unauthenticated);
    expect(await createPropertyAction(validPayload())).toEqual(unauthenticated);
    expect(await deletePropertyAction(crypto.randomUUID())).toEqual(unauthenticated);
    expect(await getPropertyGeometryAction(crypto.randomUUID())).toEqual(unauthenticated);
    expect(await listPropertyMapItemsAction()).toEqual(unauthenticated);
    expect(state.logged).toEqual([]);
  });

  it("CA07: lists only the signed-in user's properties", async () => {
    const other = await insertUser(testDb.db);
    signInAs(other);
    await createPropertyAction(validPayload({ name: "Foreign" }));
    const userId = await signIn();
    await createPropertyAction(validPayload());
    expect(await namesOf(userId)).toEqual(["Sítio Boa Vista"]);
  });

  it("CA03/CA05: lists the signed-in user's properties for the map, with polygon and sampling figures", async () => {
    signInAs(await insertUser(testDb.db));
    await createPropertyAction(validPayload({ name: "Foreign" }));
    await signIn();
    await createPropertyAction(validPayload());
    const result = await listPropertyMapItemsAction();
    expect(result).toMatchObject({
      ok: true,
      data: [{ name: "Sítio Boa Vista", polygon: square, samplingCount: 0, positionedPoints: 0 }],
    });
    if (result.ok) expect(result.data).toHaveLength(1);
  });

  const ring = (...points: unknown[]) => ({ type: "Polygon", coordinates: [points] });

  it.each([
    ["longitude 200", validPayload({ polygon: ring([200, 0], [0.009, 0], [0.009, 0.009], [200, 0]) }), "polygon"],
    ["latitude -95", validPayload({ polygon: ring([0, -95], [0.009, 0], [0.009, 0.009], [0, -95]) }), "polygon"],
    ["coordinate abc", validPayload({ polygon: ring(["abc", 0], [0.009, 0], [0.009, 0.009], ["abc", 0]) }), "polygon"],
    ["a two-point polygon", validPayload({ polygon: ring([0, 0], [0.009, 0.009]) }), "polygon"],
    ["an empty name", validPayload({ name: "   " }), "name"],
    ["a non-object body", "junk", ""],
  ])("CA09/CA11: answers invalid for %s, storing nothing", async (_case, payload, field) => {
    const userId = await signIn();
    const result = await createPropertyAction(payload);
    expect(result).toMatchObject({ ok: true, data: { status: "invalid", fieldErrors: { [field]: expect.any(Array) } } });
    expect(await namesOf(userId)).toEqual([]);
  });

  it("CA08: answers name.duplicate for a name the account already uses", async () => {
    const userId = await signIn();
    await createPropertyAction(validPayload());
    const result = await createPropertyAction(validPayload({ name: " SÍTIO boa vista " }));
    expect(result).toEqual({ ok: true, data: { status: "invalid", fieldErrors: { name: ["name.duplicate"] } } });
    expect(await namesOf(userId)).toEqual(["Sítio Boa Vista"]);
  });

  it("CA17: takes the owner only from the session, ignoring userId and id in the payload", async () => {
    const other = await insertUser(testDb.db);
    const forcedId = crypto.randomUUID();
    const userId = await signIn();
    const result = await createPropertyAction(validPayload({ userId: other, id: forcedId }));
    expect(result).toMatchObject({ ok: true, data: { status: "created", property: { name: "Sítio Boa Vista" } } });
    if (result.ok && result.data.status === "created") expect(result.data.property.id).not.toBe(forcedId);
    expect(await namesOf(userId)).toEqual(["Sítio Boa Vista"]);
    expect(await namesOf(other)).toEqual([]);
  });

  async function createdId(): Promise<string> {
    const result = await createPropertyAction(validPayload());
    if (!result.ok || result.data.status !== "created") throw new Error("expected the property to be created");
    return result.data.property.id;
  }

  it("CA10: deletes the signed-in user's property, which leaves the list", async () => {
    const userId = await signIn();
    const id = await createdId();
    expect(await deletePropertyAction(id)).toEqual({ ok: true, data: undefined });
    expect(await namesOf(userId)).toEqual([]);
  });

  it("CA17: answers someone else's, missing and malformed ids with notFound, deleting nothing", async () => {
    const owner = await signIn();
    const id = await createdId();
    await signIn();
    const notFound = { ok: false, reason: "notFound" };
    const tricky = { toString: () => id };
    for (const target of [id, crypto.randomUUID(), "x' or '1'='1", 7, undefined, null, tricky, [id]]) {
      expect(await deletePropertyAction(target)).toEqual(notFound);
    }
    expect(await namesOf(owner)).toEqual(["Sítio Boa Vista"]);
  });

  describe("CT11: geometry of a linked property", () => {
    const notFound = { ok: false, reason: "notFound" };

    it("CA14: gives the owner the polygon with the drawn closed ring", async () => {
      await signIn();
      expect(await getPropertyGeometryAction(await createdId())).toEqual({ ok: true, data: square });
    });

    it("CA14: refuses a signed-out visitor, returning no geometry", async () => {
      await signIn();
      const id = await createdId();
      state.session = { status: "guest" };
      expect(await getPropertyGeometryAction(id)).toEqual(unauthenticated);
    });

    it("CA14: answers someone else's property with notFound", async () => {
      await signIn();
      const id = await createdId();
      await signIn();
      expect(await getPropertyGeometryAction(id)).toEqual(notFound);
    });

    it.each([
      ["a malformed id", "abc"],
      ["a non-text id", 123],
      ["a missing id", crypto.randomUUID()],
    ])("CA14: answers %s with notFound, like someone else's", async (_case, id) => {
      await signIn();
      expect(await getPropertyGeometryAction(id)).toEqual(notFound);
    });
  });

  it("CA17: answers unavailable when the database is down, logging no SQL", async () => {
    const closed = await createTestDatabase();
    await closed.close();
    await signIn();
    state.db = closed.db;
    expect(await listPropertiesAction()).toEqual({ ok: false, reason: "unavailable" });
    expect(await createPropertyAction(validPayload())).toEqual({ ok: false, reason: "unavailable" });
    expect(await listPropertyMapItemsAction()).toEqual({ ok: false, reason: "unavailable" });
    expect(state.logged).toHaveLength(3);
    for (const message of state.logged) expect(message).toMatch(/^\[account\] operation failed: \w+$/);
  }, TEST_DATABASE_TIMEOUT_MS);
});
