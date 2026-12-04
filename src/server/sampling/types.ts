import type { Location } from "@/server/history/location";

/** Longest sample name or value saved: the client cuts to it and the server refuses more. */
export const MAX_SAMPLE_TEXT = 500;

/** Situation of one CSV sample, as shown by the import wizard. */
export type SamplingSampleStatus = "ok" | "incomplete" | "error";

/** One sample of a sampling: form values kept as typed, even when incomplete or invalid (CA01). */
export type SamplingSampleEntry = {
  name: string;
  status: SamplingSampleStatus;
  values: Record<string, string>;
  calculated: string[];
  location: Location | null;
};

/** A whole CSV import, validated and ready to be saved (CA01). */
export type SamplingEntry = {
  /** Generated once per import and resent on retries, so a save never happens twice. */
  clientKey: string;
  fileName: string | null;
  propertyId: string | null;
  samples: SamplingSampleEntry[];
};

export type SaveSamplingResult = { id: string };

/** New link and plot positions of a saved sampling, one position per sample in `position` order. */
export type SamplingPlacement = { propertyId: string | null; locations: (Location | null)[] };
