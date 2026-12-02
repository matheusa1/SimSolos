import { and, eq } from "drizzle-orm";
import type { Database } from "@/server/db/database";
import { analysis } from "@/server/db/schema";
import { isAnalysisId } from "./fields";

/**
 * Permanently removes the user's analysis; correction and bounds go with it (ON DELETE CASCADE).
 * False when not found or not the owner's, the same answer for both (CA17, CA18).
 */
export async function deleteAnalysis(db: Database, userId: string, id: string): Promise<boolean> {
  if (!isAnalysisId(id)) return false;
  const deleted = await db
    .delete(analysis)
    .where(and(eq(analysis.id, id), eq(analysis.userId, userId)))
    .returning({ id: analysis.id });
  return deleted.length > 0;
}
