import { and, count, desc, eq, isNotNull, sql } from "drizzle-orm";
import type { Database } from "@/server/db/database";
import { property, sampling, samplingSample } from "@/server/db/schema";
import type { PropertySummary } from "./properties-repository";
import type { GeoJsonPolygon } from "./property-input";
import { geoJsonColumn, summaryColumns } from "./property-rows";

/** A property as the map screen shows it: summary, polygon and sampling figures (CA03, CA05, CA06). */
export type PropertyMapItem = PropertySummary & {
  polygon: GeoJsonPolygon;
  samplingCount: number;
  positionedPoints: number;
};

/** The account's samplings linked to a property. */
const linkedTo = (userId: string) => and(eq(sampling.userId, userId), isNotNull(sampling.propertyId));

/** Number of the account's samplings per linked property. */
function samplingCounts(db: Database, userId: string) {
  return db
    .select({ propertyId: sampling.propertyId, total: count().as("sampling_total") })
    .from(sampling)
    .where(linkedTo(userId))
    .groupBy(sampling.propertyId)
    .as("sampling_counts");
}

/** Positioned samples of each linked sampling that has at least one. */
function positionedPerSampling(db: Database, userId: string) {
  return db
    .select({
      propertyId: sampling.propertyId,
      samplingId: sampling.id,
      updatedAt: sampling.updatedAt,
      positioned: count().as("positioned"),
    })
    .from(sampling)
    .innerJoin(samplingSample, eq(samplingSample.samplingId, sampling.id))
    .where(and(linkedTo(userId), isNotNull(samplingSample.location)))
    .groupBy(sampling.id)
    .as("positioned_per_sampling");
}

/** Per property, the positioned samples of the most recently updated sampling that has any (never summed). */
function latestPositioned(db: Database, userId: string) {
  const perSampling = positionedPerSampling(db, userId);
  return db
    .selectDistinctOn([perSampling.propertyId], { propertyId: perSampling.propertyId, positioned: perSampling.positioned })
    .from(perSampling)
    .orderBy(perSampling.propertyId, desc(perSampling.updatedAt), desc(perSampling.samplingId))
    .as("latest_positioned");
}

/** The account's properties for the map, newest first, in a single query. */
export async function listPropertyMapItems(db: Database, userId: string): Promise<PropertyMapItem[]> {
  const counts = samplingCounts(db, userId);
  const latest = latestPositioned(db, userId);
  const rows = await db
    .select({
      ...summaryColumns,
      geoJson: geoJsonColumn,
      samplingCount: sql<number>`coalesce(${counts.total}, 0)::int`,
      positionedPoints: sql<number>`coalesce(${latest.positioned}, 0)::int`,
    })
    .from(property)
    .leftJoin(counts, eq(counts.propertyId, property.id))
    .leftJoin(latest, eq(latest.propertyId, property.id))
    .where(eq(property.userId, userId))
    .orderBy(desc(property.createdAt), property.id);
  return rows.map(({ geoJson, ...row }) => ({ ...row, polygon: JSON.parse(geoJson) as GeoJsonPolygon }));
}
