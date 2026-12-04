import { integer, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { analysis } from "./analysis";
import { decimal } from "./columns";

/** Snapshot of the custom interpretation bounds used by an analysis: one row per bound. */
export const analysisRuleBound = pgTable(
  "analysis_rule_bound",
  {
    analysisId: uuid("analysis_id")
      .notNull()
      .references(() => analysis.id, { onDelete: "cascade" }),
    ruleId: text("rule_id").notNull(),
    position: integer("position").notNull(),
    upperBound: decimal("upper_bound").notNull(),
  },
  (table) => [primaryKey({ columns: [table.analysisId, table.ruleId, table.position] })],
);
