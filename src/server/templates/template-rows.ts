import { and, asc, eq, sql } from "drizzle-orm";
import { sanitizeSavedMappings, type SavedMapping } from "@/components/analysis/csv-import/model/saved-mappings";
import type { Database } from "@/server/db/database";
import { csvTemplate, csvTemplateColumn, user } from "@/server/db/schema";

export type TemplateName = { id: string; name: string };

type TemplateRow = {
  id: string;
  name: string;
  delimiter: "," | ";";
  element: string | null;
  header: string | null;
  unit: string | null;
};

/** Serializes the template writes of one account, so name checks done in JS stay race-free. */
export async function lockAccount(tx: Database, userId: string): Promise<void> {
  await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("no key update");
}

export function readTemplateNames(tx: Database, userId: string): Promise<TemplateName[]> {
  return tx.select({ id: csvTemplate.id, name: csvTemplate.name }).from(csvTemplate).where(eq(csvTemplate.userId, userId));
}

function groupRows(rows: readonly TemplateRow[]): unknown[] {
  const byId = new Map<string, { name: string; mapping: { delimiter: string; columns: Record<string, unknown> } }>();
  for (const row of rows) {
    const entry = byId.get(row.id) ?? { name: row.name, mapping: { delimiter: row.delimiter, columns: {} } };
    if (row.element !== null) entry.mapping.columns[row.element] = { header: row.header, unit: row.unit };
    byId.set(row.id, entry);
  }
  return [...byId.values()];
}

/** The account templates in creation order, rebuilt and checked with the browser rules. */
export async function readTemplates(db: Database, userId: string): Promise<SavedMapping[]> {
  const rows = await db
    .select({
      id: csvTemplate.id,
      name: csvTemplate.name,
      delimiter: csvTemplate.delimiter,
      element: csvTemplateColumn.element,
      header: csvTemplateColumn.header,
      unit: csvTemplateColumn.unit,
    })
    .from(csvTemplate)
    .leftJoin(csvTemplateColumn, eq(csvTemplateColumn.templateId, csvTemplate.id))
    .where(eq(csvTemplate.userId, userId))
    .orderBy(asc(csvTemplate.createdAt), asc(csvTemplate.id));
  return sanitizeSavedMappings(groupRows(rows));
}

async function insertColumns(tx: Database, templateId: string, saved: SavedMapping): Promise<void> {
  const columns = Object.entries(saved.mapping.columns).map(([element, choice]) => ({ templateId, element, ...choice }));
  if (columns.length > 0) await tx.insert(csvTemplateColumn).values(columns);
}

/** Inserts in list order; the offset keeps creation times strictly increasing inside one transaction. */
export async function insertTemplates(tx: Database, userId: string, list: readonly SavedMapping[]): Promise<void> {
  for (const [index, saved] of list.entries()) {
    const createdAt = sql`clock_timestamp() + ${index} * interval '1 microsecond'`;
    const values = { userId, name: saved.name, delimiter: saved.mapping.delimiter, createdAt };
    const [row] = await tx.insert(csvTemplate).values(values).returning({ id: csvTemplate.id });
    if (row) await insertColumns(tx, row.id, saved);
  }
}

/** Overwrites a template keeping its creation time, hence its position in the list. */
export async function replaceTemplate(tx: Database, userId: string, id: string, saved: SavedMapping): Promise<void> {
  await tx
    .update(csvTemplate)
    .set({ name: saved.name, delimiter: saved.mapping.delimiter })
    .where(and(eq(csvTemplate.id, id), eq(csvTemplate.userId, userId)));
  await tx.delete(csvTemplateColumn).where(eq(csvTemplateColumn.templateId, id));
  await insertColumns(tx, id, saved);
}
