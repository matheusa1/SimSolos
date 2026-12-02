import { isInsidePolygon } from "./plot-geometry";
import type { PlacementOutcome, Position } from "./plot-geometry-types";

// Client-side feedback only; the server revalidates with ST_Covers
export function placementOutcome(point: Position, ring: Position[]): PlacementOutcome {
  return isInsidePolygon(point, ring) ? { ok: true, point } : { ok: false, reason: "outside" };
}
