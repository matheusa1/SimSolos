import { and, eq } from "drizzle-orm";
import type { Database } from "@/server/db/database";
import { sampling, samplingSample } from "@/server/db/schema";
import { assertPlaceableLocations, locationPoint } from "@/server/history/location";
import { assertLinkableProperty } from "@/server/history/property-link";
import type { SamplingEntry, SamplingSampleEntry, SaveSamplingResult } from "./types";
import { updateSamplingPlacement } from "./update-sampling";

/** Same rules as the analyses: only the user's property, and each position inside its polygon (CA03). */
async function assertSavable(db: Database, userId: string, entry: SamplingEntry): Promise<void> {
  await assertLinkableProperty(db, userId, entry.propertyId);
  const locations = entry.samples.map((sample) => sample.location);
  await assertPlaceableLocations(db, userId, entry.propertyId, locations);
}

function sampleRow(samplingId: string, sample: SamplingSampleEntry, position: number) {
  const { location, ...fields } = sample;
  return { samplingId, position, ...fields, location: location && locationPoint(location) };
}

/**
 * The sampling an earlier attempt of this import already saved (its response was lost): it takes the
 * link and positions sent now, which may have changed meanwhile.
 */
async function reuseSaved(db: Database, userId: string, entry: SamplingEntry): Promise<SaveSamplingResult> {
  const [saved] = await db
    .select({ id: sampling.id })
    .from(sampling)
    .where(and(eq(sampling.userId, userId), eq(sampling.clientKey, entry.clientKey)));
  if (!saved) throw new Error("sampling insert returned no row");
  const locations = entry.samples.map((sample) => sample.location);
  await updateSamplingPlacement(db, userId, saved.id, { propertyId: entry.propertyId, locations });
  return { id: saved.id };
}

/**
 * Saves a whole CSV import with every sample, valid or not, as a new sampling (CA01); the same import
 * sent again returns the sampling already saved. A foreign property or a misplaced position throws
 * `AccountError` and nothing is saved (CA03). Server-side only.
 */
export async function saveSampling(db: Database, userId: string, entry: SamplingEntry): Promise<SaveSamplingResult> {
  return db.transaction(async (tx) => {
    await assertSavable(tx, userId, entry);
    const { propertyId, fileName, clientKey } = entry;
    const [row] = await tx
      .insert(sampling)
      .values({ userId, propertyId, fileName, clientKey })
      .onConflictDoNothing({ target: [sampling.userId, sampling.clientKey] })
      .returning({ id: sampling.id });
    if (!row) return reuseSaved(tx, userId, entry);
    await tx.insert(samplingSample).values(entry.samples.map((sample, position) => sampleRow(row.id, sample, position)));
    return { id: row.id };
  });
}
