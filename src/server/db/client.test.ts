import { afterEach, describe, expect, it, vi } from "vitest";

const DATABASE_URL = "postgres://user:pass@127.0.0.1:5434/test";

async function importClient() {
  vi.resetModules();
  return import("./client");
}

// The first import loads the database driver, which can exceed the default timeout on a busy machine.
describe("database client", { timeout: 30_000 }, () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("does not throw at import time when DATABASE_URL is missing", async () => {
    vi.stubEnv("DATABASE_URL", "");
    await expect(importClient()).resolves.toBeDefined();
  });

  it("throws DatabaseNotConfiguredError only when the database is requested without DATABASE_URL", async () => {
    vi.stubEnv("DATABASE_URL", "");
    const { getDb, DatabaseNotConfiguredError } = await importClient();
    expect(() => getDb()).toThrow(DatabaseNotConfiguredError);
  });

  it("creates the database lazily once and reuses it", async () => {
    vi.stubEnv("DATABASE_URL", DATABASE_URL);
    const { getDb } = await importClient();
    expect(getDb()).toBe(getDb());
  });

  it("uses a short connection timeout so an unavailable database fails fast", async () => {
    const { createPoolConfig, CONNECTION_TIMEOUT_MS } = await importClient();
    const config = createPoolConfig(DATABASE_URL);
    expect(config.connectionString).toBe(DATABASE_URL);
    expect(config.connectionTimeoutMillis).toBe(CONNECTION_TIMEOUT_MS);
    expect(CONNECTION_TIMEOUT_MS).toBeLessThanOrEqual(5000);
  });

  it("CA23: limits each query on the client and on the server so a hanging query fails", async () => {
    const { createPoolConfig, QUERY_TIMEOUT_MS } = await importClient();
    const config = createPoolConfig(DATABASE_URL);
    expect(config.query_timeout).toBe(QUERY_TIMEOUT_MS);
    expect(config.statement_timeout).toBe(QUERY_TIMEOUT_MS);
    expect(QUERY_TIMEOUT_MS).toBeLessThanOrEqual(5000);
  });
});
