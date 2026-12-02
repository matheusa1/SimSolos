import { and, eq } from "drizzle-orm";
import type { Database } from "@/server/db/database";
import { analysis } from "@/server/db/schema";
import { isAnalysisId, normalizeAnalysisName } from "./fields";

/**
 * Sets or erases (blank) the name of the user's analysis, changing nothing else: neither the data
 * nor `last_interpreted_at`, so the order stays (CA16). False when not found or not the owner's (CA18).
 * Throws RangeError for a name that is too long; callers validate first.
 */
export async function renameAnalysis(db: Database, userId: string, id: string, name: string | null): Promise<boolean> {
  const normalized = normalizeAnalysisName(name);
  if (!normalized.ok) throw new RangeError("analysis name is too long");
  if (!isAnalysisId(id)) return false;
  const updated = await db
    .update(analysis)
    .set({ name: normalized.value })
    .where(and(eq(analysis.id, id), eq(analysis.userId, userId)))
    .returning({ id: analysis.id });
  return updated.length > 0;
}
