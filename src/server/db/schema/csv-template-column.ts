import { pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { csvTemplate } from "./csv-template";

/** One mapped column of a CSV template: which header holds an element, in which unit. */
export const csvTemplateColumn = pgTable(
  "csv_template_column",
  {
    templateId: uuid("template_id")
      .notNull()
      .references(() => csvTemplate.id, { onDelete: "cascade" }),
    element: text("element").notNull(),
    header: text("header").notNull(),
    unit: text("unit").notNull(),
  },
  (table) => [primaryKey({ columns: [table.templateId, table.element] })],
);
