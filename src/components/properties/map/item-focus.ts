import { LIST_HEADING_ID } from "@/components/properties/list/focus-ids";

export const propertyItemId = (id: string) => `property-item-${id}`;

/** Focus goes back to the item of the closed popup, or to the list heading if the search hides it. */
export function focusPropertyItem(id: string): void {
  const target = document.getElementById(propertyItemId(id)) ?? document.getElementById(LIST_HEADING_ID);
  target?.focus();
}
