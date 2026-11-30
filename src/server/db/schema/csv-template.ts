import { sql } from "drizzle-orm";
import { pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { timestampTz } from "./columns";
import { csvDelimiterEnum } from "./enums";

/** A saved CSV column mapping. The name is stored already trimmed. */
export const csvTemplate = pgTable(
  "csv_template",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    delimiter: csvDelimiterEnum("delimiter").notNull(),
    createdAt: timestampTz("created_at").defaultNow().notNull(),
    updatedAt: timestampTz("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  // Template names are case-insensitive per account (CA19).
  (table) => [uniqueIndex("csv_template_user_name_unique").on(table.userId, sql`lower(${table.name})`)],
);
