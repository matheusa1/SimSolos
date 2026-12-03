import bbox from "@turf/bbox";
import distance from "@turf/distance";
import { convertLength, point } from "@turf/helpers";
import type { PropertyPolygon } from "./types";

export const MAX_CELLS = 2500;
export const CELL_DIVISIONS = 40;
export const MIN_CELL_KM = 0.005;
/** A narrow property still gets this many cells across its shorter side, floor permitting. */
export const MIN_CELLS_ACROSS = 5;

type GridSizeOptions = { divisions?: number; maxCells?: number; minCellKm?: number };

const edgeKm = (a: [number, number], b: [number, number]) =>
  distance(point(a), point(b), { units: "kilometers" });

/** Length turf's grid gives a span in degrees: it ignores that longitude degrees shrink with latitude. */
const gridKm = (degrees: number) => convertLength(degrees, "degrees", "kilometers");

/**
 * Cell edge in km: width / divisions, reduced so a narrow property still has cells across, floored at
 * minCellKm, then grown so the grid turf builds stays under maxCells.
 */
export function gridCellSizeKm(property: PropertyPolygon, options: GridSizeOptions = {}): number {
  const { divisions = CELL_DIVISIONS, maxCells = MAX_CELLS, minCellKm = MIN_CELL_KM } = options;
  const [west, south, east, north] = bbox(property);
  const midLat = (south + north) / 2;
  const width = edgeKm([west, midLat], [east, midLat]);
  const spanX = gridKm(east - west);
  const spanY = gridKm(north - south);
  const base = Math.max(Math.min(width / divisions, Math.min(spanX, spanY) / MIN_CELLS_ACROSS), minCellKm);
  const cappedMin = Math.sqrt((spanX * spanY) / maxCells);
  return Math.max(base, cappedMin);
}
