import { and, eq, sql } from "drizzle-orm";
import { AccountError } from "@/server/account/with-account";
import type { Database } from "@/server/db/database";
import { sampling } from "@/server/db/schema";
import { isAnalysisId } from "@/server/history/fields";
import type { SamplingDocument, UpdateSamplingResult } from "./types";
import { assertSavableDocument, replaceSamples } from "./write-samples";

/**
 * Locks the user's sampling until the end of the transaction. A malformed, missing, deleted or
 * foreign id is "notFound" alike, and nothing is ever created for it (CA11).
 */
async function lockOwnedSampling(db: Database, userId: string, samplingId: string): Promise<void> {
  if (!isAnalysisId(samplingId)) throw new AccountError("notFound");
  const [owned] = await db
    .select({ id: sampling.id })
    .from(sampling)
    .where(and(eq(sampling.id, samplingId), eq(sampling.userId, userId)))
    .for("update");
  if (!owned) throw new AccountError("notFound");
}

/** Writes an already checked document over the sampling; the caller holds the transaction. */
export async function rewriteSampling(db: Database, samplingId: string, document: SamplingDocument): Promise<UpdateSamplingResult> {
  const { name, propertyId } = document;
  const [row] = await db
    .update(sampling)
    .set({ name, propertyId, updatedAt: sql`now()` })
    .where(eq(sampling.id, samplingId))
    .returning({ updatedAt: sampling.updatedAt });
  if (!row) throw new Error("sampling update returned no row");
  await replaceSamples(db, samplingId, document.samples);
  return row;
}

/**
 * Rewrites the user's saved sampling with the whole document sent (name, link, samples and
 * positions), never creating another (CA07). Any refusal saves nothing (CA03).
 */
export async function updateSampling(db: Database, userId: string, samplingId: string, document: SamplingDocument): Promise<UpdateSamplingResult> {
  return db.transaction(async (tx) => {
    await lockOwnedSampling(tx, userId, samplingId);
    await assertSavableDocument(tx, userId, document);
    return rewriteSampling(tx, samplingId, document);
  });
}
