import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { postgis } from "@electric-sql/pglite-postgis";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { insertUser } from "../testing/fixtures";
import { TEST_DATABASE_TIMEOUT_MS } from "../testing/test-database";
import * as schema from ".";

const MIGRATIONS_FOLDER = path.resolve(import.meta.dirname, "../../../../drizzle");
// Last migration before samplings got a name, a client id and an origin.
const LAST_CSV_ONLY_MIGRATION = "0005_normal_magik";

/** Copy of `drizzle/` whose journal stops at `lastTag`, to set up data the next migrations must carry over. */
async function migrationsUpTo(lastTag: string): Promise<string> {
  const folder = await mkdtemp(path.join(tmpdir(), "migrations-"));
  await cp(MIGRATIONS_FOLDER, folder, { recursive: true });
  const journalPath = path.join(folder, "meta/_journal.json");
  const journal = JSON.parse(await readFile(journalPath, "utf8")) as { entries: { tag: string }[] };
  const lastIndex = journal.entries.findIndex((entry) => entry.tag === lastTag);
  await writeFile(journalPath, JSON.stringify({ ...journal, entries: journal.entries.slice(0, lastIndex + 1) }));
  return folder;
}

describe("sampling migration of CSV-only samplings", () => {
  const client = new PGlite({ extensions: { postgis } });
  const db = drizzle({ client, schema });
  let oldMigrations: string;

  beforeAll(async () => {
    oldMigrations = await migrationsUpTo(LAST_CSV_ONLY_MIGRATION);
    await migrate(db, { migrationsFolder: oldMigrations });
    const userId = await insertUser(db);
    await db.execute(sql`
      insert into sampling (id, user_id, file_name) values
        ('00000000-0000-4000-8000-000000000001', ${userId}, 'talhao.csv'),
        ('00000000-0000-4000-8000-000000000002', ${userId}, null)
    `);
    await db.execute(sql`
      insert into sampling_sample (id, sampling_id, position, name, status, values, calculated) values
        ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001', 0, 'A1', 'ok', '{}', '[]');
    `);
    await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(async () => {
    await client.close();
    await rm(oldMigrations, { recursive: true, force: true });
  });

  it("names an existing sampling after its CSV file, or a fallback without one", async () => {
    const result = await db.execute<{ name: string }>(sql`select name from sampling order by id`);
    expect(result.rows.map((row) => row.name)).toEqual(["talhao.csv", "Amostragem"]);
  });

  it("gives existing samples their row id as client id and the CSV origin", async () => {
    const result = await db.execute<{ client_id: string; origin: string }>(sql`select client_id, origin from sampling_sample`);
    expect(result.rows).toEqual([{ client_id: "00000000-0000-4000-8000-0000000000a1", origin: "csv" }]);
  });
});
