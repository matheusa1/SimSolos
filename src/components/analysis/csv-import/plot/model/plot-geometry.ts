import type { Position } from "./plot-geometry-types";

const EPSILON = 1e-12;

function isOnSegment(p: Position, a: Position, b: Position): boolean {
  const cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  if (Math.abs(cross) > EPSILON) return false;
  const withinX = p[0] >= Math.min(a[0], b[0]) - EPSILON && p[0] <= Math.max(a[0], b[0]) + EPSILON;
  const withinY = p[1] >= Math.min(a[1], b[1]) - EPSILON && p[1] <= Math.max(a[1], b[1]) + EPSILON;
  return withinX && withinY;
}

function crossesRay(p: Position, a: Position, b: Position): boolean {
  if (a[1] > p[1] === b[1] > p[1]) return false;
  const xAtY = a[0] + ((p[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
  return p[0] < xAtY;
}

// Outer ring only; ring may be open or closed. Border and vertices count as inside.
export function isInsidePolygon(point: Position, ring: Position[]): boolean {
  if (ring.length < 3) return false;
  let inside = false;
  let onEdge = false;
  ring.forEach((b, i) => {
    const a = ring[(i + ring.length - 1) % ring.length] as Position;
    if (isOnSegment(point, a, b)) onEdge = true;
    if (crossesRay(point, a, b)) inside = !inside;
  });
  return onEdge || inside;
}
