import { z } from "zod";
import { type Location, parseLocation } from "@/server/history/location";
import { linkedPropertyIdSchema } from "@/server/schemas/analysis";
import { MAX_SAMPLES } from "./entry";
import type { SamplingPlacement } from "./types";

/** At most one position per sample of a saved sampling. */
const placementSchema = z.object({
  propertyId: linkedPropertyIdSchema,
  locations: z.array(z.unknown()).max(MAX_SAMPLES),
});

/** Untrusted placement from the client; null when anything is malformed, absent positions become null. */
export function parsePlacement(raw: unknown): SamplingPlacement | null {
  const parsed = placementSchema.safeParse(raw);
  if (!parsed.success) return null;
  const locations: (Location | null)[] = [];
  for (const rawLocation of parsed.data.locations) {
    const location = parseLocation(rawLocation);
    if (!location.ok) return null;
    locations.push(location.location);
  }
  return { propertyId: parsed.data.propertyId, locations };
}
