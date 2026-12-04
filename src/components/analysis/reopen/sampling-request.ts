import type { RestorableSampling, SamplingPageState } from "./sampling-page-state";

/** What the screen holds when the address asks for a sampling. */
export type SamplingScreen = {
  /** The id the address asked for last, already applied, confirmed or cancelled. */
  handledId: string | null;
  /** The saved sampling on the screen (restored or saved after an import); null when none is. */
  openId: string | null;
  hasSamples: boolean;
  /** The account is known: before that, a restored sampling could not be adopted for saving. */
  accountReady: boolean;
};

export type SamplingRequestStep =
  | { type: "wait" | "ignore" }
  | { type: "apply" | "confirm"; sampling: RestorableSampling };

/**
 * What to do with the sampling the address asks for (CA05, CA06): restore it on an empty screen,
 * ask before replacing another one, and never apply the same request twice nor reload the same
 * sampling already open.
 */
export function samplingRequestStep(request: SamplingPageState, screen: SamplingScreen): SamplingRequestStep {
  if (request.kind !== "restorable" || request.id === screen.handledId) return { type: "ignore" };
  if (!screen.accountReady) return { type: "wait" };
  if (request.id === screen.openId) return { type: "ignore" };
  return { type: screen.hasSamples ? "confirm" : "apply", sampling: request };
}

/** A replace confirmation only holds while the address still asks for that sampling. */
export function shownConfirmation(pending: RestorableSampling | null, request: SamplingPageState): RestorableSampling | null {
  return request.kind === "restorable" && request.id === pending?.id ? pending : null;
}

/** The id to remember once a request is looked at; an address without one forgets it. */
export function handledSamplingId(request: SamplingPageState): string | null {
  return request.kind === "restorable" ? request.id : null;
}
