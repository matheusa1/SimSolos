import { index, integer, jsonb, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { geographyPoint } from "./columns";
import { samplingSampleStatusEnum } from "./enums";
import { sampling } from "./sampling";

/** Bump when the shape of `values`/`calculated` changes, so older samplings can still be read. */
export const SAMPLING_SAMPLE_FORMAT_VERSION = 1;

/** One sample of a saved sampling, kept as typed in the form: invalid values must fit too (CA01). */
export const samplingSample = pgTable(
  "sampling_sample",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    samplingId: uuid("sampling_id")
      .notNull()
      .references(() => sampling.id, { onDelete: "cascade" }),
    // Order of the sample in the CSV.
    position: integer("position").notNull(),
    name: text("name").notNull(),
    status: samplingSampleStatusEnum("status").notNull(),
    // Form field name → text as typed.
    values: jsonb("values").$type<Record<string, string>>().notNull(),
    // Names of the fields whose value was calculated instead of typed.
    calculated: jsonb("calculated").$type<string[]>().notNull(),
    formatVersion: integer("format_version").default(SAMPLING_SAMPLE_FORMAT_VERSION).notNull(),
    // Where the sample was positioned inside the linked property; null when not positioned.
    location: geographyPoint("location"),
  },
  (table) => [
    unique("sampling_sample_position_unique").on(table.samplingId, table.position),
    index("sampling_sample_sampling_idx").on(table.samplingId),
    index("sampling_sample_location_idx").using("gist", table.location),
  ],
);
