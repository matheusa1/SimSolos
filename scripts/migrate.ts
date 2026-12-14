import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

/**
 * Applies the SQL migrations in `drizzle/` and exits. Used by the Docker image on startup
 * (bundled to `migrate.mjs`), so a fresh database is ready without drizzle-kit.
 */
async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const pool = new Pool({ connectionString });
  try {
    await migrate(drizzle({ client: pool }), {
      migrationsFolder: process.env.MIGRATIONS_DIR ?? "./drizzle",
    });
    console.log("[migrate] migrations applied");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error("[migrate] failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
