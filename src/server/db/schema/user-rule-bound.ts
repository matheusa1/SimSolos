import { integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { decimal } from "./columns";

/** Current custom interpretation bounds of an account: one row per bound. */
export const userRuleBound = pgTable(
  "user_rule_bound",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ruleId: text("rule_id").notNull(),
    position: integer("position").notNull(),
    upperBound: decimal("upper_bound").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.ruleId, table.position] })],
);
