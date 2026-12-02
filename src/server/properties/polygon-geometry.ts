import { edgesOf, samePosition, type Edge, type Position } from "./polygon-structure";

/** Areas (in squared degrees) at or below this are treated as zero; ~1 cm² near the equator. */
const ZERO_AREA_EPSILON = 1e-12;

/** Number of distinct positions in a closed ring. */
export function countDistinctVertices(ring: Position[]): number {
  return new Set(ring.map(([lon, lat]) => `${lon},${lat}`)).size;
}

/** True when two consecutive positions are equal, i.e. the ring has a zero-length edge. */
export function hasConsecutiveRepeats(ring: Position[]): boolean {
  return edgesOf(ring).some(([a, b]) => samePosition(a, b));
}

/** Area of the triangle abc, computed relative to `a` to limit cancellation errors. */
function triangleArea(a: Position, b: Position, c: Position): number {
  return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
}

/**
 * True when every vertex lies on the line through the first edge (a zero-area ring).
 * Signed (shoelace) area is not used: a symmetric figure-eight also sums to zero,
 * and a ring that is neither collinear nor self-intersecting always has positive area.
 * Expects no consecutive repeats, so the first edge has a non-zero length.
 */
export function isCollinear(ring: Position[]): boolean {
  const [first] = edgesOf(ring);
  if (!first) return true;
  const [a, b] = first;
  return ring.every((c) => triangleArea(a, b, c) <= ZERO_AREA_EPSILON);
}

/** Sign of the cross product (b - a) x (c - a): 1 left turn, -1 right turn, 0 collinear. */
function orientation(a: Position, b: Position, c: Position): number {
  return Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
}

/** True when `p`, known to be collinear with segment ab, lies within its bounding box. */
function onSegment(a: Position, b: Position, p: Position): boolean {
  const withinLon = Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]);
  return withinLon && Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1]);
}

/** True when two segments cross or touch, endpoints included. */
function segmentsTouch([a, b]: Edge, [c, d]: Edge): boolean {
  const [o1, o2, o3, o4] = [orientation(a, b, c), orientation(a, b, d), orientation(c, d, a), orientation(c, d, b)];
  if (o1 !== o2 && o3 !== o4) return true;
  return (
    (o1 === 0 && onSegment(a, b, c)) ||
    (o2 === 0 && onSegment(a, b, d)) ||
    (o3 === 0 && onSegment(c, d, a)) ||
    (o4 === 0 && onSegment(c, d, b))
  );
}

/** Edges i < j share a vertex when they are neighbors, including the last and first edges. */
function areAdjacent(i: number, j: number, edgeCount: number): boolean {
  return j === i + 1 || (i === 0 && j === edgeCount - 1);
}

/** True when any two non-adjacent edges of a closed ring cross or touch (O(n²), fine for parcels). */
export function isSelfIntersecting(ring: Position[]): boolean {
  const edges = edgesOf(ring);
  return edges.some((edge, i) =>
    edges.some((other, j) => j > i && !areAdjacent(i, j, edges.length) && segmentsTouch(edge, other)),
  );
}
