import type { SessionSnapshot } from "./session-snapshot";

export type AccountState = { status: "loading" } | { status: "anonymous" } | { status: "registered"; name: string; userId: string };

/** An anonymous session and no session look the same to the user. */
export function readAccountState({ data, isPending }: SessionSnapshot): AccountState {
  if (isPending) return { status: "loading" };
  if (!data || data.user.isAnonymous) return { status: "anonymous" };
  return { status: "registered", name: data.user.name, userId: data.user.id };
}

export const INITIAL_ACCOUNT_STATE: AccountState = { status: "loading" };

function isSameState(a: AccountState, b: AccountState): boolean {
  if (a.status === "registered" && b.status === "registered") return a.userId === b.userId && a.name === b.name;
  return a.status === b.status;
}

/**
 * The library reports pending again on every refetch of an absent session. Loading is only shown
 * until the first resolution; later the last resolved state stays, so its links are not remounted.
 * Returns `previous` itself when nothing changed.
 */
export function nextAccountState(previous: AccountState, session: SessionSnapshot): AccountState {
  if (session.isPending) return previous;
  const next = readAccountState(session);
  return isSameState(previous, next) ? previous : next;
}
