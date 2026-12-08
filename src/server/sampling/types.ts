import type { AccountResult } from "@/server/account/with-account";
import type { Location } from "@/server/history/location";

/** Longest sample name or value saved: the client cuts to it and the server refuses more. */
export const MAX_SAMPLE_TEXT = 500;

/** Longest sampling name: at least the file names saved before samplings had a name (CA08). */
export const MAX_SAMPLING_NAME = 255;

/** Most samples a sampling holds: the screen stops adding at it and the server refuses more. */
export const MAX_SAMPLES = 2000;

/** Situation of one sample, as shown by the samples panel. */
export type SamplingSampleStatus = "ok" | "incomplete" | "error";

/** Where a sample came from: a CSV row or typed by hand. */
export type SamplingSampleOrigin = "csv" | "manual";

/** One sample of a sampling: form values kept as typed, even when incomplete or invalid (CA07). */
export type SamplingSampleEntry = {
  /** Id the client gave the sample, unique within the sampling. */
  clientId: string;
  name: string;
  status: SamplingSampleStatus;
  origin: SamplingSampleOrigin;
  values: Record<string, string>;
  calculated: string[];
  location: Location | null;
};

/** Everything the user can edit in a sampling: every rewrite sends all of it (CA07). */
export type SamplingDocument = {
  name: string;
  propertyId: string | null;
  samples: SamplingSampleEntry[];
};

/** A new sampling, validated and ready to be saved (CA07). */
export type SamplingEntry = SamplingDocument & {
  /** Generated once per sampling and resent on retries, so a save never happens twice. */
  clientKey: string;
  /** Name of the CSV it was imported from; null when built by hand. */
  fileName: string | null;
};

/** `updatedAt` is when the write happened, as reading the sampling back reports it. */
export type UpdateSamplingResult = { updatedAt: Date };

export type SaveSamplingResult = UpdateSamplingResult & { id: string };

/** What a save or rewrite answers; "propertyNotFound" is about the linked property, not the sampling. */
export type SamplingWriteResult<T> = AccountResult<T> | { ok: false; reason: "propertyNotFound" };
