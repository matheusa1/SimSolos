import type { PropertyPolygon, SamplePoint } from "../types";

export const squareProperty: PropertyPolygon = {
  type: "Feature",
  properties: {},
  geometry: { type: "Polygon", coordinates: [[[-47.0, -15.0], [-46.99, -15.0], [-46.99, -14.99], [-47.0, -14.99], [-47.0, -15.0]]] },
};

export const lShapeProperty: PropertyPolygon = {
  type: "Feature",
  properties: {},
  geometry: {
    type: "Polygon",
    coordinates: [[[-47.0, -15.0], [-46.98, -15.0], [-46.98, -14.99], [-46.99, -14.99], [-46.99, -14.98], [-47.0, -14.98], [-47.0, -15.0]]],
  },
};

/** About 100 km wide, so the grid must be coarsened to respect MAX_CELLS. */
export const hugeProperty: PropertyPolygon = {
  type: "Feature",
  properties: {},
  geometry: { type: "Polygon", coordinates: [[[-47.0, -15.0], [-46.0, -15.0], [-46.0, -14.0], [-47.0, -14.0], [-47.0, -15.0]]] },
};

export const sample = (id: string, lng: number, lat: number, p?: number): SamplePoint => ({
  id,
  lng,
  lat,
  values: { p },
});

export const threeSamples = (a = 10, b = 20, c = 30): SamplePoint[] => [
  sample("a", -46.999, -14.999, a),
  sample("b", -46.991, -14.999, b),
  sample("c", -46.995, -14.991, c),
];
