import { z } from "zod";
import { parseLocation } from "@/server/history/location";
import { linkedPropertyIdSchema } from "@/server/schemas/analysis";
import type { SamplingEntry, SamplingSampleEntry } from "./types";

/** Same as the CSV import cap (`MAX_DATA_ROWS`), so every import the screen accepts can be saved (CA01). */
export const MAX_SAMPLES = 2000;
const MAX_FIELDS = 30;
/** Invalid values keep the raw CSV cell, so text is generous but still finite. */
const MAX_TEXT = 500;

const fieldValuesSchema = z
  .record(z.string().max(64), z.string().max(MAX_TEXT))
  .refine((values) => Object.keys(values).length <= MAX_FIELDS);

/** Values are free text on purpose: incomplete and invalid samples are saved as typed (CA01). */
const sampleSchema = z.object({
  name: z.string().trim().min(1).max(MAX_TEXT),
  status: z.enum(["ok", "incomplete", "error"]),
  values: fieldValuesSchema,
  calculated: z.array(z.string().max(64)).max(MAX_FIELDS),
  location: z.unknown(),
});

const fileNameSchema = z
  .string()
  .trim()
  .max(255)
  .nullish()
  .transform((name) => name || null);

const samplingSchema = z.object({
  clientKey: z.uuid(),
  fileName: fileNameSchema,
  propertyId: linkedPropertyIdSchema,
  samples: z.array(sampleSchema).min(1).max(MAX_SAMPLES),
});

type RawSample = z.output<typeof sampleSchema>;

function parseSample({ location, ...sample }: RawSample): SamplingSampleEntry | null {
  const parsed = parseLocation(location);
  return parsed.ok ? { ...sample, location: parsed.location } : null;
}

/**
 * Validates a sampling sent by the client. Returns null when anything is malformed, so nothing is
 * saved; a position without a linked property is refused too (CA03).
 */
export function parseSamplingEntry(raw: unknown): SamplingEntry | null {
  const parsed = samplingSchema.safeParse(raw);
  if (!parsed.success) return null;
  const samples: SamplingSampleEntry[] = [];
  for (const sample of parsed.data.samples) {
    const parsedSample = parseSample(sample);
    if (parsedSample === null) return null;
    samples.push(parsedSample);
  }
  const positioned = samples.some((sample) => sample.location !== null);
  return positioned && parsed.data.propertyId === null ? null : { ...parsed.data, samples };
}
