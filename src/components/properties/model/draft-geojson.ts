import type { FeatureCollection, Geometry } from "geojson";
import { toGeoJsonPolygon, type DrawState } from "./draw-state";
import type { Position } from "./geo-types";

function outlineOf(state: DrawState): Geometry | null {
  const polygon = toGeoJsonPolygon(state);
  if (polygon) return polygon;
  if (state.vertices.length < 2) return null;
  return { type: "LineString", coordinates: state.vertices.map((p): Position => [p[0], p[1]]) };
}

/** What the map renders for the draft: an open line while drawing, a polygon once closed. */
export function draftGeoJson(state: DrawState): FeatureCollection {
  const geometry = outlineOf(state);
  const features = geometry ? [{ type: "Feature" as const, properties: {}, geometry }] : [];
  return { type: "FeatureCollection", features };
}
