import { and, eq } from "drizzle-orm";
import type { Database } from "@/server/db/database";
import { sampling } from "@/server/db/schema";
import type { SamplingEntry, SaveSamplingResult } from "./types";
import { rewriteSampling } from "./update-sampling";
import { assertSavableDocument, insertSamples } from "./write-samples";

/**
 * The sampling an earlier attempt of this save already created (its response was lost): it takes the
 * whole document sent now (already checked), which may have changed meanwhile.
 */
async function reuseSaved(db: Database, userId: string, entry: SamplingEntry): Promise<SaveSamplingResult> {
  const [saved] = await db
    .select({ id: sampling.id })
    .from(sampling)
    .where(and(eq(sampling.userId, userId), eq(sampling.clientKey, entry.clientKey)))
    .for("update");
  if (!saved) throw new Error("sampling insert returned no row");
  const { updatedAt } = await rewriteSampling(db, saved.id, entry);
  return { id: saved.id, updatedAt };
}

/**
 * Saves a whole sampling, CSV or manual, with every sample, complete or not (CA07); the same save
 * sent again returns the sampling already saved. A foreign property or a misplaced position throws
 * `AccountError` and nothing is saved (CA03). Server-side only.
 */
export async function saveSampling(db: Database, userId: string, entry: SamplingEntry): Promise<SaveSamplingResult> {
  return db.transaction(async (tx) => {
    await assertSavableDocument(tx, userId, entry);
    const { name, propertyId, fileName, clientKey } = entry;
    const [row] = await tx
      .insert(sampling)
      .values({ userId, name, propertyId, fileName, clientKey })
      .onConflictDoNothing({ target: [sampling.userId, sampling.clientKey] })
      .returning({ id: sampling.id, updatedAt: sampling.updatedAt });
    if (!row) return reuseSaved(tx, userId, entry);
    await insertSamples(tx, row.id, entry.samples);
    return row;
  });
}
