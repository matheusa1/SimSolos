"use client";

import { useRef, useState } from "react";
import type { MapPoint } from "@/components/map/map-point";
import type { PropertyMapItem } from "@/server/properties/property-map-repository";
import { pointMessage } from "./announcement-messages";
import { useAnnouncer } from "./use-announcer";
import { useCreateDialog } from "./use-create-dialog";
import { usePropertySearch } from "./use-property-search";
import { usePropertySelection } from "./use-property-selection";
import { useSelectionEffects } from "./use-selection-effects";

/** State shared by the parts of the screen. */
export function useMapScreen(items: PropertyMapItem[]) {
  const selection = usePropertySelection(items);
  const { message, announce } = useAnnouncer();
  const search = usePropertySearch(items, announce);
  const createdIdRef = useRef<string | null>(null);
  const dialog = useCreateDialog((id) => {
    createdIdRef.current = id;
    search.clear();
    selection.select(id);
  });
  const [point, setPoint] = useState<MapPoint | null>(null);
  const showPoint = (next: MapPoint) => {
    setPoint(next);
    announce(pointMessage(next));
  };
  useSelectionEffects(selection, createdIdRef, announce);
  return { selection, search, dialog, point, showPoint, message };
}
