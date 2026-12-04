import { and, eq, inArray } from "drizzle-orm";
import { sameName, type SavedMapping } from "@/components/analysis/csv-import/model/saved-mappings";
import type { SaveResult } from "@/components/analysis/csv-import/model/saved-mappings-store";
import type { Database } from "@/server/db/database";
import { csvTemplate } from "@/server/db/schema";
import { parseImportInput, type SaveTemplateInput } from "./template-input";
import { insertTemplates, lockAccount, readTemplateNames, readTemplates, replaceTemplate } from "./template-rows";

export function listTemplates(db: Database, userId: string): Promise<SavedMapping[]> {
  return readTemplates(db, userId);
}

/** Same rules as the browser store: trimmed name, case-insensitive clash answered "exists" unless replacing. */
export async function saveTemplate(db: Database, userId: string, input: SaveTemplateInput): Promise<SaveResult> {
  const saved: SavedMapping = { name: input.name.trim(), mapping: input.mapping };
  if (saved.name === "") return "empty-name";
  return db.transaction(async (tx) => {
    await lockAccount(tx, userId);
    const existing = (await readTemplateNames(tx, userId)).find((row) => sameName(row.name, saved.name));
    if (!existing) await insertTemplates(tx, userId, [saved]);
    else if (input.replace) await replaceTemplate(tx, userId, existing.id, saved);
    else return "exists";
    return "saved";
  });
}

export async function removeTemplate(db: Database, userId: string, name: string): Promise<void> {
  await db.transaction(async (tx) => {
    await lockAccount(tx, userId);
    const ids = (await readTemplateNames(tx, userId)).filter((row) => sameName(row.name, name)).map((row) => row.id);
    if (ids.length > 0) await tx.delete(csvTemplate).where(and(eq(csvTemplate.userId, userId), inArray(csvTemplate.id, ids)));
  });
}

/** Copies browser templates whose names the account lacks; the account version wins (CA21). Returns how many were added. */
export async function importMissingTemplates(db: Database, userId: string, raw: unknown): Promise<number> {
  const incoming = parseImportInput(raw);
  if (incoming.length === 0) return 0;
  return db.transaction(async (tx) => {
    await lockAccount(tx, userId);
    const names = await readTemplateNames(tx, userId);
    const missing = incoming.filter((saved) => !names.some((row) => sameName(row.name, saved.name)));
    await insertTemplates(tx, userId, missing);
    return missing.length;
  });
}
