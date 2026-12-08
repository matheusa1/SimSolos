import type { AccountResult } from "@/server/account/with-account";
import type { SavedSampling } from "@/server/sampling/get-sampling";
import type { LinkedProperty } from "../csv-import/model/property-link";
import type { Sample } from "../csv-import/model/sample-types";
import { restoreSampling } from "../csv-import/model/sampling-restore";

/** The sampling asked by the address: none, one to restore, or a notice without any data (CA09). */
export type RestorableSampling = { kind: "restorable"; id: string; name: string; samples: Sample[]; linked: LinkedProperty | null };

export type SamplingPageState = { kind: "none" } | { kind: "unavailable" } | RestorableSampling;

/** The history search params the analysis page reads. */
export type HistoryParams = { analysis: unknown; sampling: unknown };

/**
 * What the analysis page restores for the `sampling` search param (CA05). One history item per
 * address: when `analysis` is also there, the analysis wins and the sampling is not even loaded.
 * Any failure (no account, foreign, missing or malformed id, database down) is the same notice (CA08).
 */
export async function samplingPageState(
  { analysis, sampling }: HistoryParams,
  load: (rawId: unknown) => Promise<AccountResult<SavedSampling>>,
): Promise<SamplingPageState> {
  if (sampling === undefined || analysis !== undefined) return { kind: "none" };
  const loaded = await load(sampling);
  if (!loaded.ok) return { kind: "unavailable" };
  const { state, linked, name } = restoreSampling(loaded.data);
  return { kind: "restorable", id: loaded.data.id, name, samples: state ? [...state.samples] : [], linked };
}
