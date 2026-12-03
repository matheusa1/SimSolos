import bbox from "@turf/bbox";
import distance from "@turf/distance";
import { point } from "@turf/helpers";
import type { PropertyPolygon } from "./types";

export const MAX_CELLS = 2500;
export const CELL_DIVISIONS = 40;
export const MIN_CELL_KM = 0.005;

type GridSizeOptions = { divisions?: number; maxCells?: number; minCellKm?: number };

const edgeKm = (a: [number, number], b: [number, number]) =>
  distance(point(a), point(b), { units: "kilometers" });

/** Cell edge in km: width / divisions, floored at minCellKm, grown so the grid stays under maxCells. */
export function gridCellSizeKm(property: PropertyPolygon, options: GridSizeOptions = {}): number {
  const { divisions = CELL_DIVISIONS, maxCells = MAX_CELLS, minCellKm = MIN_CELL_KM } = options;
  const [west, south, east, north] = bbox(property);
  const midLat = (south + north) / 2;
  const width = edgeKm([west, midLat], [east, midLat]);
  const height = edgeKm([west, south], [west, north]);
  const base = Math.max(width / divisions, minCellKm);
  const cappedMin = Math.sqrt((width * height) / maxCells);
  return Math.max(base, cappedMin);
}
