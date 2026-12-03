import type { SamplesState } from "./samples-state";

export type ApplySyncStep = { type: "start" } | { type: "adopt"; id: string } | { type: "reset" };

/**
 * What applying a sampling does to its saving: a signed-in user's import creates one (CA01), a reopened
 * one is rewritten in place without a new save (CA06); a visitor or an empty sampling keeps nothing.
 */
export function applySyncStep(
  registered: boolean,
  state: SamplesState | null,
  restoredId: string | undefined,
): ApplySyncStep {
  if (!registered || !state) return { type: "reset" };
  return restoredId ? { type: "adopt", id: restoredId } : { type: "start" };
}
