import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolConfig } from "pg";
import type { Database } from "./database";
import * as schema from "./schema";

/** Fails fast when the database is unreachable, so callers can degrade gracefully (CA23). */
export const CONNECTION_TIMEOUT_MS = 3000;

/** A hanging query (lock, stalled network) fails instead of holding the caller forever (CA23). */
export const QUERY_TIMEOUT_MS = 5000;

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("DATABASE_URL is not set");
    this.name = "DatabaseNotConfiguredError";
  }
}

export function createPoolConfig(connectionString: string): PoolConfig {
  return {
    connectionString,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    query_timeout: QUERY_TIMEOUT_MS,
    statement_timeout: QUERY_TIMEOUT_MS,
  };
}

/** Kept on `globalThis` so `next dev` hot reloads reuse the same connection pool. */
const cache = globalThis as typeof globalThis & { simsoloDb?: Database };

function createDatabase(connectionString: string): Database {
  const pool = new Pool(createPoolConfig(connectionString));
  // An idle client error must not crash the server; the next query reports the failure.
  pool.on("error", (error: Error & { code?: string }) =>
    console.error("[db] idle client error", error.code ?? error.name),
  );
  return drizzle({ client: pool, schema });
}

/** Returns the shared database, created on first use. Importing this module never connects. */
export function getDb(): Database {
  if (cache.simsoloDb) return cache.simsoloDb;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new DatabaseNotConfiguredError();
  cache.simsoloDb = createDatabase(connectionString);
  return cache.simsoloDb;
}
