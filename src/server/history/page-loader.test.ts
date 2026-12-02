import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "@/server/db/database";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "@/server/db/testing/test-database";
import { createHistoryPageLoader, DATABASE_CHECK_TIMEOUT_MS, type HistoryPageLoaderDependencies } from "./page-loader";

type Loaded = Awaited<ReturnType<HistoryPageLoaderDependencies["loadHistory"]>>;

const GUEST = { ok: false, reason: "unauthenticated" } as const;
const UNAVAILABLE = { ok: false, reason: "unavailable" } as const;

function loader(overrides: Partial<HistoryPageLoaderDependencies> & Pick<HistoryPageLoaderDependencies, "getDb">) {
  const logger = { error: vi.fn() };
  const load = createHistoryPageLoader({ loadHistory: async () => GUEST, logger, ...overrides });
  return { load, logger };
}

describe("history page loader", () => {
  let openDb: TestDatabase;
  let closedDb: TestDatabase;

  beforeAll(async () => {
    openDb = await createTestDatabase();
    closedDb = await createTestDatabase();
    await closedDb.close();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => openDb.close());

  it("CA02: keeps the sign-in invitation for a guest when the database answers", async () => {
    const { load, logger } = loader({ getDb: () => openDb.db });
    expect(await load(undefined)).toEqual(GUEST);
    expect(logger.error).not.toHaveBeenCalled();
  });

  it("CA23: reports unavailability to a guest when the database is down", async () => {
    const { load, logger } = loader({ getDb: () => closedDb.db });
    expect(await load(undefined)).toEqual(UNAVAILABLE);
    expect(logger.error).toHaveBeenCalledTimes(1);
  });

  it("CA23: treats a database that cannot be configured as unavailable, logging no error message", async () => {
    const { load, logger } = loader({
      getDb: () => {
        throw Object.assign(new Error("postgres://user:secret@host/db"), { name: "DatabaseNotConfiguredError" });
      },
    });
    expect(await load(undefined)).toEqual(UNAVAILABLE);
    expect(logger.error).toHaveBeenCalledWith("[history] database check failed: DatabaseNotConfiguredError");
  });

  it("CA23: gives up on a database that does not answer in time", async () => {
    const hanging = { execute: () => new Promise(() => {}) } as unknown as Database;
    const { load, logger } = loader({ getDb: () => hanging, timeoutMs: 10 });
    expect(await load(undefined)).toEqual(UNAVAILABLE);
    expect(logger.error).toHaveBeenCalledWith("[history] database check timed out");
    expect(DATABASE_CHECK_TIMEOUT_MS).toBeLessThanOrEqual(5000);
  });

  it.each<Loaded>([UNAVAILABLE, { ok: true, data: { items: [], page: 1, totalPages: 1 } }])(
    "does not check the database again for other results (%j)",
    async (result) => {
      const getDb = vi.fn(() => openDb.db);
      const loadHistory = vi.fn(async () => result);
      const { load } = loader({ getDb, loadHistory });
      expect(await load("2")).toEqual(result);
      expect(loadHistory).toHaveBeenCalledWith("2");
      expect(getDb).not.toHaveBeenCalled();
    },
  );
});
