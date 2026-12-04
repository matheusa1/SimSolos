import { sql } from "drizzle-orm";
import { RULES_VERSION } from "@/reference-data/rules-version";
import type { Database } from "@/server/db/database";
import { analysis, analysisCorrection, analysisRuleBound } from "@/server/db/schema";
import { boundColumns, correctionColumns, reportColumns } from "./columns";
import { contentHash } from "./content-hash";
import { assertPlaceableLocation, locationPoint } from "./location";
import { assertLinkableProperty } from "./property-link";
import type { HistoryEntry } from "./types";

export type SaveAnalysisResult = { id: string; created: boolean };

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/**
 * Inserts the analysis or, when the user already has one with the same content, only refreshes
 * `last_interpreted_at` and `rules_version`, and moves it to the new property if one is given
 * (without one the link is kept). The UNIQUE (user_id, content_hash) makes it atomic.
 * `xmax = 0` holds only for a row inserted by this statement, not for one updated on conflict.
 */
async function upsertAnalysis(tx: Transaction, userId: string, entry: HistoryEntry): Promise<SaveAnalysisResult> {
  const [row] = await tx
    .insert(analysis)
    .values({
      userId,
      propertyId: entry.propertyId,
      location: entry.location && locationPoint(entry.location),
      sampleLabel: entry.sampleLabel,
      ...reportColumns(entry.input),
      rulesVersion: RULES_VERSION,
      contentHash: contentHash(entry),
    })
    .onConflictDoUpdate({
      target: [analysis.userId, analysis.contentHash],
      set: {
        lastInterpretedAt: sql`now()`,
        rulesVersion: RULES_VERSION,
        propertyId: sql`coalesce(excluded.property_id, ${analysis.propertyId})`,
        // The saved point only survives while the property stays the same: a point of property A is not inside B (CA10).
        location: sql`case when excluded.property_id is not null and excluded.property_id is distinct from ${analysis.propertyId} then excluded.location else coalesce(excluded.location, ${analysis.location}) end`,
      },
    })
    .returning({ id: analysis.id, created: sql<boolean>`xmax = 0` });
  if (!row) throw new Error("analysis upsert returned no row");
  return row;
}

async function insertDetails(tx: Transaction, analysisId: string, entry: HistoryEntry): Promise<void> {
  await tx.insert(analysisCorrection).values({ analysisId, ...correctionColumns(entry.config) });
  const bounds = boundColumns(entry.overrides).map((bound) => ({ analysisId, ...bound }));
  if (bounds.length > 0) await tx.insert(analysisRuleBound).values(bounds);
}

/**
 * Saves an interpretation in the user's history without duplicates (CA10, CA11), linked to the
 * user's property when given (CA16); any other property is "notFound" and nothing is saved. Server-side only.
 */
export async function saveAnalysis(db: Database, userId: string, entry: HistoryEntry): Promise<SaveAnalysisResult> {
  await assertLinkableProperty(db, userId, entry.propertyId);
  await assertPlaceableLocation(db, userId, entry.propertyId, entry.location);
  return db.transaction(async (tx) => {
    const saved = await upsertAnalysis(tx, userId, entry);
    if (saved.created) await insertDetails(tx, saved.id, entry);
    return saved;
  });
}
