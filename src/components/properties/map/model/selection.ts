import type { PropertyMapItem } from "@/server/properties/property-map-repository";

/** Id of the selected property; null when nothing is selected. */
export type Selection = string | null;

/** "select" also serves a just created property, whose id may arrive before the reloaded list. */
export type SelectionAction = { type: "select"; id: string } | { type: "close" } | { type: "removed"; id: string };

export function selectionReducer(selection: Selection, action: SelectionAction): Selection {
  if (action.type === "select") return action.id;
  if (action.type === "close") return null;
  return selection === action.id ? null : selection;
}

/** The selected item, or null when its id is not (or no longer) in the list. */
export function selectedProperty(items: PropertyMapItem[], selection: Selection): PropertyMapItem | null {
  return items.find((item) => item.id === selection) ?? null;
}
