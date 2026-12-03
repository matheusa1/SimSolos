import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "../database";
import { createTestDatabase, TEST_DATABASE_TIMEOUT_MS, type TestDatabase } from "./test-database";

const EXPECTED_TABLES = [
  "account",
  "analysis",
  "analysis_correction",
  "analysis_rule_bound",
  "csv_template",
  "csv_template_column",
  // Created by `CREATE EXTENSION postgis`.
  "geography_columns",
  "geometry_columns",
  "property",
  "sampling",
  "sampling_sample",
  "session",
  // Created by `CREATE EXTENSION postgis`.
  "spatial_ref_sys",
  "user",
  "user_rule_bound",
  "verification",
];

describe("createTestDatabase", () => {
  let testDb: TestDatabase;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  }, TEST_DATABASE_TIMEOUT_MS);

  afterAll(() => testDb.close());

  it("applies the migrations from drizzle/ to an in-memory database", async () => {
    const result = await testDb.db.execute<{ table_name: string }>(
      sql`select table_name from information_schema.tables where table_schema = 'public' order by table_name`,
    );
    expect(result.rows.map((row) => row.table_name)).toEqual(EXPECTED_TABLES);
  });

  it("exposes a handle assignable to the driver-agnostic Database type", async () => {
    const db: Database = testDb.db;
    await expect(db.transaction(async (tx) => tx.execute(sql`select 1`))).resolves.toBeDefined();
  });
});
