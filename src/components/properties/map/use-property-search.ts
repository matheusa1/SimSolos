"use client";

import { useState } from "react";
import type { PropertyMapItem } from "@/server/properties/property-map-repository";
import { resultsMessage } from "./announcement-messages";
import { propertyRows } from "./model/map-view";
import { searchProperties } from "./model/search";

export function usePropertySearch(items: PropertyMapItem[], announce: (message: string) => void) {
  const [query, setQuery] = useState("");
  const change = (next: string) => {
    setQuery(next);
    announce(resultsMessage(searchProperties(items, next).length));
  };
  const clear = () => setQuery("");
  return { query, change, clear, rows: propertyRows(searchProperties(items, query)) };
}

export type PropertySearch = ReturnType<typeof usePropertySearch>;
