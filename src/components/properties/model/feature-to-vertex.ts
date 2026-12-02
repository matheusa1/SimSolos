import type { Position } from "./geo-types";

type MaybePoint = { geometry?: { type?: unknown; coordinates?: unknown } } | undefined;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Vertex captured by a terra-draw point click/tap, or null when the
 * feature is not a valid point. Keeps the map adapter free of geometry rules.
 */
export function featureToVertex(feature: MaybePoint): Position | null {
  const geometry = feature?.geometry;
  if (geometry?.type !== "Point" || !Array.isArray(geometry.coordinates)) return null;
  const [longitude, latitude] = geometry.coordinates as unknown[];
  if (!isFiniteNumber(longitude) || !isFiniteNumber(latitude)) return null;
  return [longitude, latitude];
}
