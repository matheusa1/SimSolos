import { and, eq } from "drizzle-orm";
import { AccountError } from "@/server/account/with-account";
import type { Database } from "@/server/db/database";
import { sampling } from "@/server/db/schema";
import { isAnalysisId } from "@/server/history/fields";

/**
 * Permanently removes the user's sampling; its samples go with it (ON DELETE CASCADE). Analyses
 * are never touched (CA07). Missing and someone else's both fail as "notFound" (CA08).
 */
export async function deleteSampling(db: Database, userId: string, id: string): Promise<void> {
  if (!isAnalysisId(id)) throw new AccountError("notFound");
  const deleted = await db
    .delete(sampling)
    .where(and(eq(sampling.id, id), eq(sampling.userId, userId)))
    .returning({ id: sampling.id });
  if (deleted.length === 0) throw new AccountError("notFound");
}
