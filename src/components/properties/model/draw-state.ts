import type { GeoJsonPolygon, Position } from "./geo-types";

export { hasSelfIntersection } from "./self-intersection";

const MIN_VERTICES = 3;

export type DrawState = {
  readonly vertices: readonly Position[];
  readonly closed: boolean;
};

export const EMPTY_DRAW: DrawState = { vertices: [], closed: false };

/** Appends a vertex; ignored once the polygon is closed. */
export function addVertex(state: DrawState, vertex: Position): DrawState {
  if (state.closed) return state;
  return { ...state, vertices: [...state.vertices, vertex] };
}

/**
 * Removes the last vertex; ignored when empty. A closed polygon stays closed
 * while it keeps 3 or more vertices, otherwise it reopens.
 */
export function undoVertex(state: DrawState): DrawState {
  if (state.vertices.length === 0) return state;
  const vertices = state.vertices.slice(0, -1);
  return { vertices, closed: state.closed && vertices.length >= MIN_VERTICES };
}

export function clearDraw(): DrawState {
  return EMPTY_DRAW;
}

/** Closes the polygon; needs at least 3 vertices. */
export function closeDraw(state: DrawState): DrawState {
  if (state.closed || state.vertices.length < MIN_VERTICES) return state;
  return { ...state, closed: true };
}

/** Closed GeoJSON polygon, or null while the draft is open or too short. */
export function toGeoJsonPolygon(state: DrawState): GeoJsonPolygon | null {
  if (!state.closed || state.vertices.length < MIN_VERTICES) return null;
  const ring = [...state.vertices, ...state.vertices.slice(0, 1)].map((p): Position => [p[0], p[1]]);
  return { type: "Polygon", coordinates: [ring] };
}
