"use client";

import { useState } from "react";
import type { PlotApi } from "./plot-api";
import { focusMarkerSoon, isMarkerFocused } from "./plot-focus";

/** Bumps a key after each drag so the marker remounts on the draft position, keeping keyboard focus. */
export function useRemountOnDrag(id: string, place: PlotApi["place"]) {
  const [drags, setDrags] = useState(0);
  const onDragEnd = (point: { lng: number; lat: number }) => {
    const hadFocus = isMarkerFocused(id);
    setDrags((count) => count + 1);
    place(id, [point.lng, point.lat]);
    if (hadFocus) focusMarkerSoon(id);
  };
  return { drags, onDragEnd };
}
