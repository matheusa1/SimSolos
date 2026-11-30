import type { FocusTarget } from "./model/delete-focus";

/** Heading of the list, or of the empty state that replaces it. */
export const LIST_HEADING_ID = "history-list-title";

export const itemHeadingId = (id: string) => `history-item-title-${id}`;

export function focusHistoryTarget(target: FocusTarget) {
  const elementId = target.kind === "list" ? LIST_HEADING_ID : itemHeadingId(target.id);
  document.getElementById(elementId)?.focus();
}
