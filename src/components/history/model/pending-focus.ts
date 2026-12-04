import { focusAfterDelete, type FocusTarget, type ListSnapshot, type PendingDeletion } from "./delete-focus";

/** What will move focus once the list shows its result. Nothing is pending on the first load. */
export type PendingFocus = ({ kind: "removal" } & PendingDeletion) | { kind: "pageChange"; page: number };

export function pendingFocusTarget(pending: PendingFocus | null, current: ListSnapshot): FocusTarget | null {
  if (!pending) return null;
  if (pending.kind === "removal") return focusAfterDelete(pending, current);
  return current.page === pending.page ? null : { kind: "list" };
}

/** The item stays: only its own pending removal is dropped, never another one's focus. */
export function forgetRemoval(pending: PendingFocus | null, id: string): PendingFocus | null {
  return pending?.kind === "removal" && pending.id === id ? null : pending;
}
