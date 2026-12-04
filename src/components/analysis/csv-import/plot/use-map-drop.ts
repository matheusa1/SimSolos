"use client";

import type { DragEvent, RefObject } from "react";
import type { MapRef } from "@/components/ui/map";
import { dropPoint } from "@/components/analysis/csv-import/plot/model/plot-map-geo";
import type { Position } from "@/components/analysis/csv-import/plot/model/plot-geometry-types";

/** Handlers that turn a tray item dropped on the map into a lng/lat placement. */
export function useMapDrop(mapRef: RefObject<MapRef | null>, place: (id: string, point: Position) => void) {
  const onDragOver = (event: DragEvent) => event.preventDefault();
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    const map = mapRef.current;
    const id = event.dataTransfer.getData("text/plain");
    if (!map || !id) return;
    place(id, dropPoint(map, map.getCanvas().getBoundingClientRect(), event.clientX, event.clientY));
  };
  return { onDragOver, onDrop };
}
