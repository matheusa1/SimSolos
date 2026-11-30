import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema";

export type DatabaseSchema = typeof schema;

/**
 * Driver-agnostic database handle. Both the node-postgres (production) and the PGlite (tests)
 * drizzle instances satisfy it, so repositories receive it as a parameter.
 */
export type Database = PgDatabase<PgQueryResultHKT, DatabaseSchema>;
