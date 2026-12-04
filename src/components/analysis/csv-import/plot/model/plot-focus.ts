import type { Position } from "./plot-geometry-types";

export const trayItemId = (id: string): string => `plot-tray-item-${id}`;
export const markerId = (id: string): string => `plot-marker-${id}`;

/** What "place at the center of the map" does: nothing without a selected plot or a map center. */
export function centerPlacement(selectedId: string | null, point: Position | null): { id: string; point: Position } | null {
  if (!selectedId || !point) return null;
  return { id: selectedId, point };
}
