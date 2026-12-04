import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { insertSampling, insertUser, samplingSampleValues } from "@/server/db/testing/fixtures";
import { samplingSample } from "@/server/db/schema";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { accountState, signIn } from "@/server/history/testing/account-stub";
import { loadSavedSampling } from "./queries";

vi.mock("@/server/account", async () => (await import("@/server/history/testing/account-stub")).accountModuleStub);

describe("sampling queries for server components", () => {
  let testDb: TestDatabase;
  const db = () => testDb.db;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  beforeEach(() => {
    accountState.db = testDb.db;
    accountState.session = { status: "guest" };
  });

  afterAll(() => testDb.close());

  async function savedSampling(userId: string) {
    const row = await insertSampling(db(), userId);
    await db().insert(samplingSample).values([samplingSampleValues(row.id, 0), samplingSampleValues(row.id, 1)]);
    return row.id;
  }

  it("CA05: loads the signed-in user's sampling with its samples in order", async () => {
    const userId = await insertUser(db());
    const id = await savedSampling(userId);
    signIn(userId);
    const result = await loadSavedSampling(id);
    expect(result).toMatchObject({ ok: true, data: { id, samples: [{ position: 0 }, { position: 1 }] } });
  });

  it("CA08/CA09: answers someone else's, missing and malformed ids the same way", async () => {
    const id = await savedSampling(await insertUser(db()));
    signIn(await insertUser(db()));
    for (const raw of [id, crypto.randomUUID(), "abc", 1, undefined, [id]]) {
      expect(await loadSavedSampling(raw)).toEqual({ ok: false, reason: "notFound" });
    }
  });

  it("CA08: refuses visitors without an account", async () => {
    const id = await savedSampling(await insertUser(db()));
    expect(await loadSavedSampling(id)).toEqual({ ok: false, reason: "unauthenticated" });
  });

  it("CA09: reports an unreachable database as unavailable", async () => {
    signIn(await insertUser(db()));
    accountState.db = null;
    expect(await loadSavedSampling(crypto.randomUUID())).toEqual({ ok: false, reason: "unavailable" });
  });
});
