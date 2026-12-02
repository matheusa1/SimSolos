import type { Position } from "./geo-types";

type Edge = [Position, Position];

function orientation(a: Position, b: Position, c: Position): number {
  const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  return Math.sign(cross);
}

function withinBox(a: Position, b: Position, p: Position): boolean {
  return (
    p[0] >= Math.min(a[0], b[0]) &&
    p[0] <= Math.max(a[0], b[0]) &&
    p[1] >= Math.min(a[1], b[1]) &&
    p[1] <= Math.max(a[1], b[1])
  );
}

function edgesIntersect([p1, p2]: Edge, [p3, p4]: Edge): boolean {
  const o1 = orientation(p1, p2, p3);
  const o2 = orientation(p1, p2, p4);
  const o3 = orientation(p3, p4, p1);
  const o4 = orientation(p3, p4, p2);
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && withinBox(p1, p2, p3)) return true;
  if (o2 === 0 && withinBox(p1, p2, p4)) return true;
  if (o3 === 0 && withinBox(p3, p4, p1)) return true;
  return o4 === 0 && withinBox(p3, p4, p2);
}

function toEdges(vertices: readonly Position[]): Edge[] {
  const edges: Edge[] = [];
  for (let i = 1; i < vertices.length; i++) edges.push([vertices[i - 1]!, vertices[i]!]);
  return edges;
}

function areAdjacent(i: number, j: number, edgeCount: number, ring: boolean): boolean {
  return j === i + 1 || (ring && i === 0 && j === edgeCount - 1);
}

function isRing(vertices: readonly Position[]): boolean {
  const first = vertices[0];
  const last = vertices[vertices.length - 1];
  if (!first || !last || vertices.length < 4) return false;
  return first[0] === last[0] && first[1] === last[1];
}

/**
 * True when two non-adjacent edges cross or touch. A path whose first and
 * last vertices coincide is treated as a closed ring.
 */
export function hasSelfIntersection(vertices: readonly Position[]): boolean {
  const edges = toEdges(vertices);
  const ring = isRing(vertices);
  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 2; j < edges.length; j++) {
      if (areAdjacent(i, j, edges.length, ring)) continue;
      if (edgesIntersect(edges[i]!, edges[j]!)) return true;
    }
  }
  return false;
}
