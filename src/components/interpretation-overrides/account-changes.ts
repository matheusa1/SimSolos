import type { AccountResource } from "@/components/account-data/model/account-resource";
import { MUTATION_OK, outcomeOfResult, type MutationOutcome } from "@/components/account-data/model/mutation-outcome";
import type { InterpretationOverrides } from "@/reference-data";
import type { AccountResult } from "@/server/account/with-account";

/** One change of the bounds editor (same shape as the references `RuleChange`). */
export type OverridesChange = { ruleId: string; kind: "save"; bounds: readonly number[] } | { ruleId: string; kind: "restore" };

/** One request to the account: a whole table (all saved or none) or every rule back to the default. */
export type AccountStep = { kind: "table"; changes: readonly OverridesChange[] } | { kind: "restoreAll" };

type Result = AccountResult<InterpretationOverrides>;

export type RuleBoundsActions = {
  /** Every change of one table in a single transaction on the server. */
  saveTable: (changes: readonly OverridesChange[]) => Promise<Result>;
  restoreAll: () => Promise<Result>;
};

const send = (actions: RuleBoundsActions, step: AccountStep): Promise<Result> =>
  step.kind === "restoreAll" ? actions.restoreAll() : actions.saveTable(step.changes);

/**
 * One request, applied whole or not at all by the account; its answer (the resulting bounds)
 * becomes what is shown. A failure reloads, so the screen matches what the account really has.
 */
export async function applyToAccount(
  account: Pick<AccountResource<InterpretationOverrides>, "commit" | "refresh">,
  actions: RuleBoundsActions,
  userId: string,
  step: AccountStep,
): Promise<MutationOutcome> {
  const result = await send(actions, step);
  if (!result.ok) {
    account.refresh();
    return outcomeOfResult(result);
  }
  return account.commit(userId, result.data) ? MUTATION_OK : { ok: false, reason: "notReady" };
}
