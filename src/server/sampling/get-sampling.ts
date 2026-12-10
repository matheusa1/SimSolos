import { and, asc, eq, sql } from "drizzle-orm";
import type { Database } from "@/server/db/database";
import { property, sampling, samplingSample } from "@/server/db/schema";
import { isAnalysisId } from "@/server/history/fields";
import type { Location } from "@/server/history/location";
import type { SamplingSampleOrigin, SamplingSampleStatus } from "./types";

export type SavedSample = {
  position: number;
  clientId: string;
  name: string;
  status: SamplingSampleStatus;
  origin: SamplingSampleOrigin;
  values: Record<string, string>;
  calculated: string[];
  location: Location | null;
};

export type SavedSampling = {
  id: string;
  name: string;
  fileName: string | null;
  propertyId: string | null;
  propertyName: string | null;
  createdAt: Date;
  updatedAt: Date;
  samples: SavedSample[];
};

/** The geography column comes back as raw text, so the coordinates are read in SQL. */
const samplePoint = sql<SavedSample["location"]>`case when ${samplingSample.location} is null then null
  else json_build_object('lng', ST_X(${samplingSample.location}::geometry), 'lat', ST_Y(${samplingSample.location}::geometry)) end`;

function readSamples(db: Database, samplingId: string) {
  return db
    .select({
      position: samplingSample.position,
      clientId: samplingSample.clientId,
      name: samplingSample.name,
      status: samplingSample.status,
      origin: samplingSample.origin,
      values: samplingSample.values,
      calculated: samplingSample.calculated,
      location: samplePoint,
    })
    .from(samplingSample)
    .where(eq(samplingSample.samplingId, samplingId))
    .orderBy(asc(samplingSample.position));
}

type FoundSampling = { row: typeof sampling.$inferSelect; propertyName: string | null };

/** Positions only count for the linked property, so they are hidden once it is gone (CA07). */
function toSavedSampling({ row, propertyName }: FoundSampling, samples: SavedSample[]): SavedSampling {
  const linked = row.propertyId !== null && propertyName !== null;
  return {
    id: row.id,
    name: row.name,
    fileName: row.fileName,
    propertyId: linked ? row.propertyId : null,
    propertyName: linked ? propertyName : null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    samples: samples.map((sample) => ({ ...sample, location: linked ? sample.location : null })),
  };
}

async function readSampling(db: Database, userId: string, id: string): Promise<SavedSampling | null> {
  const [found] = await db
    .select({ row: sampling, propertyName: property.name })
    .from(sampling)
    .leftJoin(property, and(eq(property.id, sampling.propertyId), eq(property.userId, sampling.userId)))
    .where(and(eq(sampling.id, id), eq(sampling.userId, userId)));
  return found ? toSavedSampling(found, await readSamples(db, id)) : null;
}

/**
 * The user's sampling with its name and samples in their order, or null when it does not exist, belongs to
 * someone else or the id is malformed: the same answer for all (CA09). Positions of a deleted
 * property stay stored but are not returned (CA07). Both reads see one committed state, so a
 * concurrent rewrite never mixes a link with other positions.
 */
export async function getSampling(db: Database, userId: string, id: string): Promise<SavedSampling | null> {
  if (!isAnalysisId(id)) return null;
  return db.transaction((tx) => readSampling(tx, userId, id), { isolationLevel: "repeatable read", accessMode: "read only" });
}
