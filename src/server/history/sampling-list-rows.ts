import { and, count, eq, inArray, sql } from "drizzle-orm";
import type { Database } from "@/server/db/database";
import { property, sampling, samplingSample } from "@/server/db/schema";
import type { SamplingListItem } from "./history-types";
import { linkedSamplingProperty } from "./linked-property";

/** Positions only show with a linked property of the owner, so none count once it is deleted (CA07). */
const placedCount = sql<number>`count(${samplingSample.location}) filter (where ${property.id} is not null)`.mapWith(Number);

/** History items of the given samplings of the user (CA04); unknown or foreign ids are left out. */
export async function selectSamplingListItems(db: Database, userId: string, ids: string[]): Promise<SamplingListItem[]> {
  if (ids.length === 0) return [];
  const rows = await db
    .select({
      id: sampling.id,
      fileName: sampling.fileName,
      propertyName: property.name,
      sampleCount: count(samplingSample.id),
      placedCount,
      updatedAt: sampling.updatedAt,
    })
    .from(sampling)
    .leftJoin(property, linkedSamplingProperty)
    .leftJoin(samplingSample, eq(samplingSample.samplingId, sampling.id))
    .where(and(eq(sampling.userId, userId), inArray(sampling.id, ids)))
    .groupBy(sampling.id, property.name);
  return rows.map((row) => ({ kind: "sampling", ...row }));
}
