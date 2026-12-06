import { z } from "zod";
import { parseLocation } from "@/server/history/location";
import { linkedPropertyIdSchema } from "@/server/schemas/analysis";
import { MAX_SAMPLE_TEXT, MAX_SAMPLING_NAME, type SamplingDocument, type SamplingSampleEntry } from "./types";

/** Same as the CSV import cap (`MAX_DATA_ROWS`), so every import the screen accepts can be saved (CA07). */
export const MAX_SAMPLES = 2000;
const MAX_FIELDS = 30;
/** Fits the manual ids (`manual-<uuid>`) and the migrated ones (a uuid). */
const MAX_CLIENT_ID = 64;

const fieldValuesSchema = z
  .record(z.string().max(64), z.string().max(MAX_SAMPLE_TEXT))
  .refine((values) => Object.keys(values).length <= MAX_FIELDS);

/** Values are free text on purpose: incomplete and invalid samples are saved as typed (CA07). */
const sampleSchema = z.object({
  clientId: z.string().min(1).max(MAX_CLIENT_ID),
  name: z.string().trim().min(1).max(MAX_SAMPLE_TEXT),
  status: z.enum(["ok", "incomplete", "error"]),
  origin: z.enum(["csv", "manual"]),
  values: fieldValuesSchema,
  calculated: z.array(z.string().max(64)).max(MAX_FIELDS),
  location: z.unknown(),
});

/** A blank name is refused, so the previous one stays (CA08). */
export const samplingDocumentShape = {
  name: z.string().trim().min(1).max(MAX_SAMPLING_NAME),
  propertyId: linkedPropertyIdSchema,
  samples: z.array(sampleSchema).min(1).max(MAX_SAMPLES),
};

const documentSchema = z.object(samplingDocumentShape);

type RawSample = z.output<typeof sampleSchema>;

function parseSample({ location, ...sample }: RawSample): SamplingSampleEntry | null {
  const parsed = parseLocation(location);
  return parsed.ok ? { ...sample, location: parsed.location } : null;
}

/**
 * Only a CSV sample or a complete manual one can be placed on the map (CA12). `status` is the
 * client's own verdict and is trusted: forging it only affects the user's own sampling.
 */
const misplaced = (sample: SamplingSampleEntry) => sample.location !== null && sample.origin === "manual" && sample.status !== "ok";

/** Rules across samples: unique client ids, positions only with a link and on placeable samples (CA03). */
function isConsistent({ propertyId, samples }: SamplingDocument): boolean {
  if (new Set(samples.map((sample) => sample.clientId)).size !== samples.length) return false;
  if (samples.some(misplaced)) return false;
  return propertyId !== null || samples.every((sample) => sample.location === null);
}

/** Validated samples of an already shaped document; null when any position is malformed. */
function parseSamples(raw: RawSample[]): SamplingSampleEntry[] | null {
  const samples: SamplingSampleEntry[] = [];
  for (const rawSample of raw) {
    const sample = parseSample(rawSample);
    if (sample === null) return null;
    samples.push(sample);
  }
  return samples;
}

/** Shaped data of a document to its validated form, or null when its rules are broken. */
export function checkSamplingDocument(data: z.output<typeof documentSchema>): SamplingDocument | null {
  const samples = parseSamples(data.samples);
  if (samples === null) return null;
  const document = { name: data.name, propertyId: data.propertyId, samples };
  return isConsistent(document) ? document : null;
}

/** Validates a whole sampling sent by the client to be rewritten; null when anything is malformed (CA07). */
export function parseSamplingDocument(raw: unknown): SamplingDocument | null {
  const parsed = documentSchema.safeParse(raw);
  return parsed.success ? checkSamplingDocument(parsed.data) : null;
}
