import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import centroid from "@turf/centroid";
import type { FeatureCollection, Polygon } from "geojson";
import type { PropertyPolygon } from "./types";

type ValueGrid = FeatureCollection<Polygon, { value: number }>;

/** Keeps only the cells whose centroid lies inside the property polygon. */
export function clipToProperty(grid: ValueGrid, property: PropertyPolygon): ValueGrid {
  return {
    ...grid,
    features: grid.features.filter((cell) => booleanPointInPolygon(centroid(cell), property)),
  };
}
