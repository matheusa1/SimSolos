import type { Position } from "./geo-types";

const EARTH_RADIUS_M = 6378137;
const SQUARE_METERS_PER_HECTARE = 10_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Drops the closing vertex when the ring is already closed. */
function openRing(vertices: readonly Position[]): readonly Position[] {
  const first = vertices[0];
  const last = vertices[vertices.length - 1];
  const closed = !!first && !!last && vertices.length > 1 && first[0] === last[0] && first[1] === last[1];
  return closed ? vertices.slice(0, -1) : vertices;
}

/**
 * Spherical polygon area in hectares (Chamberlain-Duquette, same
 * formula and radius used by turf). Accepts open or closed rings.
 */
export function polygonAreaHectares(vertices: readonly Position[]): number {
  const ring = openRing(vertices);
  if (ring.length < 3) return 0;
  let total = 0;
  for (let i = 0; i < ring.length; i++) {
    const previous = ring[(i + ring.length - 1) % ring.length]!;
    const current = ring[i]!;
    const next = ring[(i + 1) % ring.length]!;
    total += (toRadians(next[0]) - toRadians(previous[0])) * Math.sin(toRadians(current[1]));
  }
  const squareMeters = (Math.abs(total) * EARTH_RADIUS_M * EARTH_RADIUS_M) / 2;
  return squareMeters / SQUARE_METERS_PER_HECTARE;
}
