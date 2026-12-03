import { describe, expect, it } from "vitest";
import type { FeatureCollection, Polygon } from "geojson";
import type { PropertyPolygon } from "./types";
import { clipToProperty } from "./clip";

type Grid = FeatureCollection<Polygon, { value: number }>;

const cell = (x: number, y: number, value: number) => ({
  type: "Feature" as const,
  properties: { value },
  geometry: {
    type: "Polygon" as const,
    coordinates: [[[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x, y]]],
  },
});

const grid = (...cells: ReturnType<typeof cell>[]): Grid => ({ type: "FeatureCollection", features: cells });

const lShape: PropertyPolygon = {
  type: "Feature",
  properties: {},
  geometry: { type: "Polygon", coordinates: [[[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2], [0, 0]]] },
};

describe("clipToProperty", () => {
  it("CA05: drops cells in the gap of an L-shaped property", () => {
    const result = clipToProperty(grid(cell(0, 0, 1), cell(1, 0, 2), cell(0, 1, 3), cell(1, 1, 4)), lShape);
    expect(result.features.map((f) => f.properties.value)).toEqual([1, 2, 3]);
  });

  it("CA05: returns an empty collection when no cell is inside", () => {
    const result = clipToProperty(grid(cell(10, 10, 1)), lShape);
    expect(result).toEqual({ type: "FeatureCollection", features: [] });
  });

  it("CA05: keeps the properties of the kept cells", () => {
    const result = clipToProperty(grid(cell(0, 0, 7.5)), lShape);
    expect(result.features[0]?.properties).toEqual({ value: 7.5 });
  });
});
