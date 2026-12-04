import { sql } from "drizzle-orm";
import { index, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { decimal, geographyPolygon, timestampTz } from "./columns";

/** A rural property drawn on the map. The name is stored already trimmed; the area comes from PostGIS. */
export const property = pgTable(
  "property",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    municipality: text("municipality"),
    notes: text("notes"),
    geom: geographyPolygon("geom").notNull(),
    areaHa: decimal("area_ha").notNull(),
    createdAt: timestampTz("created_at").defaultNow().notNull(),
  },
  (table) => [
    // Property names are case-insensitive per account (CA08).
    uniqueIndex("property_user_name_unique").on(table.userId, sql`lower(${table.name})`),
    index("property_geom_idx").using("gist", table.geom),
    // Plain DESC (nulls first) matches `ORDER BY created_at DESC` of the property list.
    index("property_user_recent_idx").on(table.userId, table.createdAt.desc().nullsFirst()),
  ],
);
