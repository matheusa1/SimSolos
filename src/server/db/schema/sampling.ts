import { index, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { timestampTz } from "./columns";
import { property } from "./property";

/** One CSV import saved as a whole (file name, linked property); its samples live in `sampling_sample`. */
export const sampling = pgTable(
  "sampling",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Optional link to a property; the sampling outlives it (CA07).
    propertyId: uuid("property_id").references(() => property.id, { onDelete: "set null" }),
    fileName: text("file_name"),
    // Key of the import that created it: a retried save finds the row instead of inserting another.
    clientKey: uuid("client_key").notNull().defaultRandom(),
    createdAt: timestampTz("created_at").defaultNow().notNull(),
    updatedAt: timestampTz("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("sampling_user_client_key_unique").on(table.userId, table.clientKey),
    // Plain DESC (nulls first) matches `ORDER BY updated_at DESC, id` of the history list.
    index("sampling_user_recent_idx").on(table.userId, table.updatedAt.desc().nullsFirst(), table.id),
    // Serves the ON DELETE SET NULL of the property FK and lookups by property.
    index("sampling_property_idx").on(table.propertyId),
  ],
);
