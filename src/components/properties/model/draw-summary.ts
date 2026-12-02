import type { DrawState } from "./draw-state";
import { polygonAreaHectares } from "./polygon-area";
import { hasSelfIntersection } from "./self-intersection";

export type DrawStatus = "empty" | "drawing" | "closed" | "selfIntersecting" | "tooFewVertices";

export type DrawSummary = {
  status: DrawStatus;
  vertexCount: number;
  closed: boolean;
  /** Raw area, for calculations. */
  areaHectares: number;
  /** Area rounded to 2 decimals, for display. */
  areaDisplay: number;
  selfIntersecting: boolean;
};

function statusOf(state: DrawState, selfIntersecting: boolean): DrawStatus {
  const count = state.vertices.length;
  if (count === 0) return "empty";
  if (selfIntersecting) return "selfIntersecting";
  if (state.closed) return "closed";
  return count < 3 ? "tooFewVertices" : "drawing";
}

/** Screen-reader friendly data about the current draft (no texts). */
export function drawSummary(state: DrawState): DrawSummary {
  const { vertices } = state;
  const path = state.closed ? [...vertices, ...vertices.slice(0, 1)] : vertices;
  const selfIntersecting = hasSelfIntersection(path);
  const areaHectares = polygonAreaHectares(vertices);
  return {
    status: statusOf(state, selfIntersecting),
    vertexCount: vertices.length,
    closed: state.closed,
    areaHectares,
    areaDisplay: Math.round(areaHectares * 100) / 100,
    selfIntersecting,
  };
}
