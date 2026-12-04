import type { AccountState } from "@/components/auth/model/account-state";
import type { SamplesState } from "./samples-state";

export type ApplySyncStep = { type: "start" } | { type: "hold" } | { type: "adopt"; id: string } | { type: "reset" };

/**
 * What applying a sampling does to its saving: a signed-in user's import creates one (CA01), a reopened
 * one is rewritten in place without a new save (CA06); a visitor or an empty sampling keeps nothing.
 * An import made before the account is known is held until it is.
 */
export function applySyncStep(
  account: AccountState["status"],
  state: SamplesState | null,
  restoredId: string | undefined,
): ApplySyncStep {
  if (!state || account === "anonymous") return { type: "reset" };
  if (account === "loading") return restoredId ? { type: "reset" } : { type: "hold" };
  return restoredId ? { type: "adopt", id: restoredId } : { type: "start" };
}
