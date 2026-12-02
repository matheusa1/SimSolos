import { index, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { decimal, geographyPoint, timestampTz } from "./columns";
import { potassiumUnitEnum } from "./enums";
import { property } from "./property";

/** One analysis of the history: the lab report as validated input, never derived values. */
export const analysis = pgTable(
  "analysis",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Optional link to a property; the analysis outlives it (CA10).
    propertyId: uuid("property_id").references(() => property.id, { onDelete: "set null" }),
    // Where the plot was sampled inside the linked property; null when not positioned (CA09).
    location: geographyPoint("location"),
    name: text("name"),
    sampleLabel: text("sample_label"),
    clayPercent: decimal("clay_percent").notNull(),
    sandPercent: decimal("sand_percent"),
    siltPercent: decimal("silt_percent"),
    phosphorusMgDm3: decimal("phosphorus_mg_dm3").notNull(),
    carbonGDm3: decimal("carbon_g_dm3").notNull(),
    phCaCl2: decimal("ph_cacl2").notNull(),
    aluminum: decimal("aluminum").notNull(),
    potentialAcidity: decimal("potential_acidity").notNull(),
    calcium: decimal("calcium"),
    magnesium: decimal("magnesium"),
    calciumPlusMagnesium: decimal("calcium_plus_magnesium"),
    potassium: decimal("potassium").notNull(),
    potassiumUnit: potassiumUnitEnum("potassium_unit").notNull(),
    targetBaseSaturation: decimal("target_base_saturation").notNull(),
    rulesVersion: text("rules_version").notNull(),
    // Derived from inputs, sample label and bounds; written once so the UNIQUE deduplicates atomically.
    contentHash: text("content_hash").notNull(),
    createdAt: timestampTz("created_at").defaultNow().notNull(),
    lastInterpretedAt: timestampTz("last_interpreted_at").defaultNow().notNull(),
  },
  (table) => [
    unique("analysis_user_content_hash_unique").on(table.userId, table.contentHash),
    // Plain DESC (nulls first) matches `ORDER BY last_interpreted_at DESC, id` of the history list.
    index("analysis_user_recent_idx").on(table.userId, table.lastInterpretedAt.desc().nullsFirst(), table.id),
    // Serves the ON DELETE SET NULL of the property FK and lookups by property.
    index("analysis_property_idx").on(table.propertyId),
    index("analysis_location_idx").using("gist", table.location),
  ],
);
