import { ptBR } from "@/i18n/pt-BR";
import type { AccountFailure, AccountResult } from "@/server/account/with-account";

/** `busy`: a change is already being saved; `notReady`: the session or the account data is still loading. */
export type MutationFailure = AccountFailure | "busy" | "notReady";

export type MutationFailed = { ok: false; reason: MutationFailure };

export type MutationOutcome = { ok: true } | MutationFailed;

export const MUTATION_OK: MutationOutcome = { ok: true };

export function outcomeOfResult(result: AccountResult<unknown>): MutationOutcome {
  return result.ok ? MUTATION_OK : { ok: false, reason: result.reason };
}

/** pt-BR text for a failed change; none on success or for an ignored repeated submit. */
export function failureMessage(outcome: { ok: true } | MutationFailed): string | null {
  if (outcome.ok || outcome.reason === "busy") return null;
  return ptBR.accountData.failures[outcome.reason];
}

export type MutationGuard = {
  run: <O extends { ok: true }>(change: () => Promise<O | MutationFailed>) => Promise<O | MutationFailed>;
  isBusy: () => boolean;
};

/** One change at a time: a repeated submit while saving is answered `busy` and does nothing. */
export function createMutationGuard(onBusyChange: (busy: boolean) => void = () => undefined): MutationGuard {
  let busy = false;
  const setBusy = (next: boolean) => {
    busy = next;
    onBusyChange(next);
  };
  const run = async <O extends { ok: true }>(change: () => Promise<O | MutationFailed>): Promise<O | MutationFailed> => {
    if (busy) return { ok: false, reason: "busy" };
    setBusy(true);
    try {
      return await change();
    } catch {
      return { ok: false, reason: "unavailable" };
    } finally {
      setBusy(false);
    }
  };
  return { run, isBusy: () => busy };
}

/** What the screen does after a change: move on, stay as it is (repeated submit) or show why it failed. */
export type MutationFeedback = { kind: "done" } | { kind: "ignored" } | { kind: "failed"; reason: MutationFailure; message: string };

export function mutationFeedback(outcome: { ok: true } | MutationFailed): MutationFeedback {
  if (outcome.ok) return { kind: "done" };
  const message = failureMessage(outcome);
  return message === null || outcome.ok ? { kind: "ignored" } : { kind: "failed", reason: outcome.reason, message };
}
