import { and, count, eq, inArray } from "drizzle-orm";
import type { Database } from "@/server/db/database";
import { property, sampling, samplingSample } from "@/server/db/schema";
import type { SamplingListItem } from "./history-types";
import { linkedSamplingProperty } from "./linked-property";

/** History items of the given samplings of the user (CA04); unknown or foreign ids are left out. */
export async function selectSamplingListItems(db: Database, userId: string, ids: string[]): Promise<SamplingListItem[]> {
  if (ids.length === 0) return [];
  const rows = await db
    .select({
      id: sampling.id,
      fileName: sampling.fileName,
      propertyName: property.name,
      sampleCount: count(samplingSample.id),
      placedCount: count(samplingSample.location),
      updatedAt: sampling.updatedAt,
    })
    .from(sampling)
    .leftJoin(property, linkedSamplingProperty)
    .leftJoin(samplingSample, eq(samplingSample.samplingId, sampling.id))
    .where(and(eq(sampling.userId, userId), inArray(sampling.id, ids)))
    .groupBy(sampling.id, property.name);
  return rows.map((row) => ({ kind: "sampling", ...row }));
}
