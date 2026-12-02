import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { postgis } from "@electric-sql/pglite-postgis";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { DatabaseSchema } from "../database";
import * as schema from "../schema";

/** PGlite boots WebAssembly Postgres: create one per test file in `beforeAll` with this timeout. */
export const TEST_DATABASE_TIMEOUT_MS = 60_000;

const MIGRATIONS_FOLDER = path.resolve(import.meta.dirname, "../../../../drizzle");

export type TestDatabase = {
  db: PgliteDatabase<DatabaseSchema>;
  close: () => Promise<void>;
};

/** In-memory Postgres (PGlite) with PostGIS available and the real migrations from `drizzle/` applied. Test-only. */
export async function createTestDatabase(): Promise<TestDatabase> {
  const client = new PGlite({ extensions: { postgis } });
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return { db, close: () => client.close() };
}
