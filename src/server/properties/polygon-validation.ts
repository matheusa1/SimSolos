import { isClosed, isWithinWorld, readSingleRing, type Position } from "./polygon-structure";
import { countDistinctVertices, hasConsecutiveRepeats, isCollinear, isSelfIntersecting } from "./polygon-geometry";
import type { FieldOutcome } from "./text-fields";

export type { Position } from "./polygon-structure";

/** GeoJSON Polygon with a single closed outer ring (first position equals the last). */
export type GeoJsonPolygon = { type: "Polygon"; coordinates: Position[][] };

export type PolygonError =
  | "required"
  | "invalid"
  | "outOfRange"
  | "tooFewVertices"
  | "notClosed"
  | "degenerate"
  | "selfIntersecting";

const MIN_DISTINCT_VERTICES = 3;
/** Three distinct vertices plus the closing position. */
const MIN_RING_POSITIONS = MIN_DISTINCT_VERTICES + 1;

/** Checks run in order, so each reports the first rule the ring breaks. */
function ringError(ring: Position[]): PolygonError | null {
  if (!isWithinWorld(ring)) return "outOfRange";
  if (ring.length < MIN_RING_POSITIONS || countDistinctVertices(ring) < MIN_DISTINCT_VERTICES) return "tooFewVertices";
  if (!isClosed(ring)) return "notClosed";
  if (hasConsecutiveRepeats(ring) || isCollinear(ring)) return "degenerate";
  if (isSelfIntersecting(ring)) return "selfIntersecting";
  return null;
}

/** Validates an untrusted GeoJSON Polygon, keeping only its type and coordinates. */
export function parsePolygon(raw: unknown): FieldOutcome<GeoJsonPolygon, PolygonError> {
  if (raw === undefined || raw === null) return { ok: false, error: "required" };
  const ring = readSingleRing(raw);
  if (!ring) return { ok: false, error: "invalid" };
  const error = ringError(ring);
  if (error) return { ok: false, error };
  return { ok: true, value: { type: "Polygon", coordinates: [ring] } };
}
