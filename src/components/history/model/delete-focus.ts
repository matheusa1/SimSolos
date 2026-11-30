export type ListSnapshot = { ids: string[]; page: number };

export type PendingDeletion = ListSnapshot & { id: string };

export type FocusTarget = { kind: "list" } | { kind: "item"; id: string };

/**
 * Where focus goes once the deleted item left the list: the item now in its place, or the list
 * heading when the page changed or emptied. Null while the item is still listed.
 */
export function focusAfterDelete(pending: PendingDeletion, current: ListSnapshot): FocusTarget | null {
  if (current.ids.includes(pending.id)) return null;
  if (current.page !== pending.page) return { kind: "list" };
  const index = Math.min(pending.ids.indexOf(pending.id), current.ids.length - 1);
  const id = current.ids[Math.max(index, 0)];
  return id ? { kind: "item", id } : { kind: "list" };
}
