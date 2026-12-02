import { ptBR } from "@/i18n/pt-BR";
import type { AccountResult } from "@/server/account";

const texts = ptBR.properties.list.deleteDialog;

/** `gone`: the property was already removed elsewhere. `failed`: nothing changed. */
export type DeletePropertyOutcome =
  | { status: "done" | "gone" }
  | { status: "failed"; message: string; needsSignIn: boolean };

/** Why a deletion was refused; nothing changed. */
export type DeletionFailure = Extract<DeletePropertyOutcome, { status: "failed" }>;

export function deletePropertyOutcome(result: AccountResult<void>): DeletePropertyOutcome {
  if (result.ok) return { status: "done" };
  if (result.reason === "notFound") return { status: "gone" };
  const needsSignIn = result.reason === "unauthenticated";
  return { status: "failed", message: needsSignIn ? texts.sessionEnded : texts.unavailable, needsSignIn };
}

/** Runs the request; one that rejects (network, server) is the same as unavailable. */
export async function runDeletion(request: () => Promise<AccountResult<void>>): Promise<DeletePropertyOutcome> {
  try {
    return deletePropertyOutcome(await request());
  } catch {
    return deletePropertyOutcome({ ok: false, reason: "unavailable" });
  }
}
