"use client";

import { useReducer, useState } from "react";
import type { PropertyMapItem } from "@/server/properties/property-map-repository";
import { focusPropertyItem } from "./item-focus";
import { selectedProperty, selectionReducer } from "./model/selection";

/** Which property is selected (none once a deleted one leaves the list, CA10); `visit` grows on each choice, so choosing it again moves the map back. */
export function usePropertySelection(items: PropertyMapItem[]) {
  const [selection, dispatch] = useReducer(selectionReducer, null);
  const [visit, setVisit] = useState(0);
  const select = (id: string) => {
    dispatch({ type: "select", id });
    setVisit((count) => count + 1);
  };
  const close = () => {
    dispatch({ type: "close" });
    if (selection) focusPropertyItem(selection);
  };
  return { selection, selected: selectedProperty(items, selection), visit, select, close };
}

export type PropertySelection = ReturnType<typeof usePropertySelection>;
