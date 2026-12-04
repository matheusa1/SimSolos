import { and, asc, eq, sql } from "drizzle-orm";
import { AccountError } from "@/server/account/with-account";
import type { Database } from "@/server/db/database";
import { sampling, samplingSample } from "@/server/db/schema";
import { isAnalysisId } from "@/server/history/fields";
import { assertPlaceableLocations, type Location } from "@/server/history/location";
import { assertLinkableProperty } from "@/server/history/property-link";
import type { SamplingPlacement } from "./types";

/**
 * Positions of the samples of the user's sampling, in order, with the sampling row locked until
 * the end of the transaction. A malformed, missing or foreign id is "notFound" alike (CA08).
 */
async function lockOwnedSamples(db: Database, userId: string, samplingId: string): Promise<number[]> {
  if (!isAnalysisId(samplingId)) throw new AccountError("notFound");
  const [owned] = await db
    .select({ id: sampling.id })
    .from(sampling)
    .where(and(eq(sampling.id, samplingId), eq(sampling.userId, userId)))
    .for("update");
  if (!owned) throw new AccountError("notFound");
  const samples = await db
    .select({ position: samplingSample.position })
    .from(samplingSample)
    .where(eq(samplingSample.samplingId, samplingId))
    .orderBy(asc(samplingSample.position));
  return samples.map((sample) => sample.position);
}

/** Only the user's property and positions inside it; a position without a property is "invalid" (CA03). */
async function assertPlacement(db: Database, userId: string, sampleCount: number, input: SamplingPlacement): Promise<void> {
  if (input.locations.length !== sampleCount) throw new AccountError("invalid");
  await assertLinkableProperty(db, userId, input.propertyId);
  await assertPlaceableLocations(db, userId, input.propertyId, input.locations);
}

/** Writes every sample location in one statement, the arrays bound as parameters (null clears one). */
async function writeLocations(db: Database, samplingId: string, positions: number[], locations: (Location | null)[]) {
  const lngs = sql.param(locations.map((location) => location?.lng ?? null));
  const lats = sql.param(locations.map((location) => location?.lat ?? null));
  await db.execute(sql`
    update ${samplingSample} set location = case when placed.lng is null then null
      else ST_SetSRID(ST_MakePoint(placed.lng, placed.lat), 4326)::geography end
    from unnest(${sql.param(positions)}::int[], ${lngs}::float8[], ${lats}::float8[]) as placed(position, lng, lat)
    where ${samplingSample.samplingId} = ${samplingId} and ${samplingSample.position} = placed.position`);
}

/**
 * Rewrites the link and the plot positions of the user's saved sampling, never creating another
 * (CA02). Positions are saved as received (null clears one); any refusal saves nothing (CA03).
 */
export async function updateSamplingPlacement(db: Database, userId: string, samplingId: string, input: SamplingPlacement): Promise<void> {
  await db.transaction(async (tx) => {
    const positions = await lockOwnedSamples(tx, userId, samplingId);
    await assertPlacement(tx, userId, positions.length, input);
    await tx.update(sampling).set({ propertyId: input.propertyId, updatedAt: sql`now()` }).where(eq(sampling.id, samplingId));
    await writeLocations(tx, samplingId, positions, input.locations);
  });
}
