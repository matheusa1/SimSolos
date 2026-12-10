import { z } from "zod";
import { samplingDocumentShape, checkSamplingDocument } from "./document";
import { MAX_SAMPLING_NAME, type SamplingEntry } from "./types";

export { MAX_SAMPLES } from "./document";

const fileNameSchema = z
  .string()
  .trim()
  .max(MAX_SAMPLING_NAME)
  .nullish()
  .transform((name) => name || null);

const entrySchema = z.object({
  ...samplingDocumentShape,
  clientKey: z.uuid(),
  fileName: fileNameSchema,
});

/**
 * Validates a new sampling sent by the client, CSV or manual. Returns null when anything is malformed,
 * so nothing is saved; a position without a linked property is refused too (CA03).
 */
export function parseSamplingEntry(raw: unknown): SamplingEntry | null {
  const parsed = entrySchema.safeParse(raw);
  if (!parsed.success) return null;
  const document = checkSamplingDocument(parsed.data);
  const { clientKey, fileName } = parsed.data;
  return document && { clientKey, fileName, ...document };
}
