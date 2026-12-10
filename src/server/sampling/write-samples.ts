import { eq } from "drizzle-orm";
import { AccountError } from "@/server/account/with-account";
import type { Database } from "@/server/db/database";
import { samplingSample } from "@/server/db/schema";
import { assertPlaceableLocations, locationPoint } from "@/server/history/location";
import { assertLinkableProperty } from "@/server/history/property-link";
import type { SamplingDocument, SamplingSampleEntry } from "./types";

/** The property to link is gone or not the user's: apart from a missing sampling, still "notFound" inside. */
export class MissingPropertyError extends AccountError {
  constructor() {
    super("notFound");
  }
}

async function assertProperty(db: Database, userId: string, propertyId: string | null): Promise<void> {
  await assertLinkableProperty(db, userId, propertyId).catch((error: unknown) => {
    throw error instanceof AccountError && error.reason === "notFound" ? new MissingPropertyError() : error;
  });
}

/** Same rules as the analyses: only the user's property, and each position inside its polygon (CA03). */
export async function assertSavableDocument(db: Database, userId: string, document: SamplingDocument): Promise<void> {
  await assertProperty(db, userId, document.propertyId);
  const locations = document.samples.map((sample) => sample.location);
  await assertPlaceableLocations(db, userId, document.propertyId, locations);
}

function sampleRow(samplingId: string, sample: SamplingSampleEntry, position: number) {
  const { location, ...fields } = sample;
  return { samplingId, position, ...fields, location: location && locationPoint(location) };
}

/** Inserts the samples of a sampling in the order received; the position is the index. */
export async function insertSamples(db: Database, samplingId: string, samples: SamplingSampleEntry[]): Promise<void> {
  await db.insert(samplingSample).values(samples.map((sample, position) => sampleRow(samplingId, sample, position)));
}

/** Replaces every sample of a sampling: the list sent is the whole list (CA07). */
export async function replaceSamples(db: Database, samplingId: string, samples: SamplingSampleEntry[]): Promise<void> {
  await db.delete(samplingSample).where(eq(samplingSample.samplingId, samplingId));
  await insertSamples(db, samplingId, samples);
}
