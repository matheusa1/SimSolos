import { afterEach, describe, expect, it, vi } from "vitest";

const DATABASE_URL = "postgres://user:pass@127.0.0.1:5434/test";
const SECRET = "a-test-secret-with-more-than-32-characters";

async function importGetAuth() {
  vi.resetModules();
  const cache = globalThis as { simsoloDb?: unknown; simsoloAuth?: unknown };
  delete cache.simsoloDb;
  delete cache.simsoloAuth;
  return import("./get-auth");
}

// The first import loads the whole auth library, which can exceed the default timeout on a busy machine.
describe("getAuth", { timeout: 30_000 }, () => {
  afterEach(() => vi.unstubAllEnvs());

  it("does not connect nor throw at import time without any environment", async () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("BETTER_AUTH_SECRET", "");
    await expect(importGetAuth()).resolves.toBeDefined();
  });

  it("throws DatabaseNotConfiguredError only when auth is requested without DATABASE_URL", async () => {
    vi.stubEnv("DATABASE_URL", "");
    const { getAuth } = await importGetAuth();
    const { DatabaseNotConfiguredError } = await import("@/server/db/client");
    expect(() => getAuth()).toThrow(DatabaseNotConfiguredError);
  });

  it("fails closed in production without BETTER_AUTH_SECRET", async () => {
    vi.stubEnv("DATABASE_URL", DATABASE_URL);
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("BETTER_AUTH_SECRET", "");
    const { getAuth } = await importGetAuth();
    const { AuthSecretMissingError } = await import("./config");
    expect(() => getAuth()).toThrow(AuthSecretMissingError);
  });

  it("creates the auth instance lazily once and reuses it", async () => {
    vi.stubEnv("DATABASE_URL", DATABASE_URL);
    vi.stubEnv("BETTER_AUTH_SECRET", SECRET);
    const { getAuth } = await importGetAuth();
    expect(getAuth()).toBe(getAuth());
  });
});
