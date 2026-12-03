import { ptBR } from "@/i18n/pt-BR";
import type { AccountFailure, AccountResult } from "@/server/account/with-account";

const texts = ptBR.history;

/** `gone`: the item left the history elsewhere. `failed`: nothing changed. */
export type HistoryActionOutcome =
  | { status: "done" | "gone"; message: string }
  | { status: "failed"; message: string; needsSignIn: boolean };

type FailureMessages = Record<Exclude<AccountFailure, "notFound">, string>;

const RENAME_FAILURES: FailureMessages = {
  invalid: texts.rename.invalid,
  unavailable: texts.rename.unavailable,
  unauthenticated: texts.sessionEnded,
};

type ItemKind = "analysis" | "sampling";

const DELETE_TEXTS: Record<ItemKind, { done: string; gone: string; failures: FailureMessages }> = {
  analysis: {
    done: texts.remove.done,
    gone: texts.gone,
    failures: { invalid: texts.remove.unavailable, unavailable: texts.remove.unavailable, unauthenticated: texts.sessionEnded },
  },
  sampling: {
    done: texts.sampling.remove.done,
    gone: texts.sampling.remove.gone,
    failures: {
      invalid: texts.sampling.remove.unavailable,
      unavailable: texts.sampling.remove.unavailable,
      unauthenticated: texts.sessionEnded,
    },
  },
};

function outcomeOf(result: AccountResult<void>, done: string, failures: FailureMessages, gone: string = texts.gone): HistoryActionOutcome {
  if (result.ok) return { status: "done", message: done };
  if (result.reason === "notFound") return { status: "gone", message: gone };
  return { status: "failed", message: failures[result.reason], needsSignIn: result.reason === "unauthenticated" };
}

export function renameOutcome(result: AccountResult<void>, name: string | null): HistoryActionOutcome {
  const done = name === null ? texts.rename.removed : texts.rename.updated;
  return outcomeOf(result, done, RENAME_FAILURES);
}

export function deleteOutcome(result: AccountResult<void>, kind: ItemKind = "analysis"): HistoryActionOutcome {
  const { done, failures, gone } = DELETE_TEXTS[kind];
  return outcomeOf(result, done, failures, gone);
}

/** A Server Action request rejects when the network or the server fails: same as unavailable. */
export async function runHistoryAction(action: () => Promise<AccountResult<void>>): Promise<AccountResult<void>> {
  try {
    return await action();
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}
