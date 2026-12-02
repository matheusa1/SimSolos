"use client";

import type { KeyboardEvent } from "react";
import { useMap } from "@/components/ui/map";
import { markerKeyAction } from "@/components/analysis/csv-import/plot/model/plot-keys";
import type { PlotApi } from "./plot-api";
import { focusTrayItem } from "./plot-focus";

/** Arrow keys nudge the focused marker, Delete/Backspace remove its position and hand focus to the tray. */
export function useMarkerKeys(id: string, plot: Pick<PlotApi, "nudge" | "remove">) {
  const { map } = useMap();
  return (event: KeyboardEvent) => {
    const action = markerKeyAction(event.key);
    if (!action || !map) return;
    event.preventDefault();
    event.stopPropagation();
    if (action.type === "nudge") return plot.nudge(id, action.direction, map.getZoom());
    plot.remove(id);
    focusTrayItem(id);
  };
}
