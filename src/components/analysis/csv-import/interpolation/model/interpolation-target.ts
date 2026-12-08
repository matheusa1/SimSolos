import { ptBR } from "@/i18n/pt-BR";
import { MIN_SAMPLES } from "@/interpolation/types";
import { fillTemplate } from "@/lib/format";
import type { LinkedProperty } from "../../model/property-link";
import type { Sample } from "../../model/sample-types";
import type { SamplesState } from "../../model/samples-state";

export type InterpolationTarget = {
  linked: LinkedProperty;
  state: SamplesState;
  /** Only the samples that have a position. */
  positioned: Sample[];
  enabled: boolean;
  /** Why the button is disabled; null when enabled. */
  disabledReason: string | null;
};

/** Interpolation needs a signed-in user and a sampling linked to a property; it opens only with enough positioned samples. */
export function interpolationTarget(
  authenticated: boolean,
  linked: LinkedProperty | null,
  state: SamplesState | null,
): InterpolationTarget | null {
  if (!authenticated || !linked || !state) return null;
  const positioned = state.samples.filter((sample) => sample.location !== null);
  const enabled = positioned.length >= MIN_SAMPLES;
  const reason = fillTemplate(ptBR.interpolation.openDisabledFewPositions, { min: MIN_SAMPLES });
  return { linked, state, positioned, enabled, disabledReason: enabled ? null : reason };
}
