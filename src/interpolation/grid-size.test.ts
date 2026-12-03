import { describe, expect, it } from "vitest";
import bbox from "@turf/bbox";
import distance from "@turf/distance";
import interpolate from "@turf/interpolate";
import { featureCollection, point } from "@turf/helpers";
import type { PropertyPolygon } from "./types";
import { CELL_DIVISIONS, MAX_CELLS, MIN_CELL_KM, gridCellSizeKm } from "./grid-size";

const rect = (w: number, h: number): PropertyPolygon => ({
  type: "Feature",
  properties: {},
  geometry: { type: "Polygon", coordinates: [[[0, 0], [w, 0], [w, h], [0, h], [0, 0]]] },
});

const kmOf = (deg: number, lat = 0) => distance(point([0, lat]), point([deg, lat]), { units: "kilometers" });

describe("gridCellSizeKm", () => {
  it("CA04: uses 1/40 of the width on a square", () => {
    expect(gridCellSizeKm(rect(0.4, 0.4))).toBeCloseTo(kmOf(0.4) / CELL_DIVISIONS, 3);
  });

  it("CA04: caps the cell count on a huge elongated property", () => {
    const size = gridCellSizeKm(rect(1, 10));
    const cells = (kmOf(1, 5) * kmOf(10)) / size ** 2;
    expect(cells).toBeLessThanOrEqual(MAX_CELLS * 1.001);
    expect(size).toBeGreaterThan(kmOf(1, 5) / CELL_DIVISIONS);
  });

  it("CA04: applies the minimum cell size on a tiny property", () => {
    expect(gridCellSizeKm(rect(0.0001, 0.0001))).toBe(MIN_CELL_KM);
  });

  it("CA04: honors a custom divisions option", () => {
    expect(gridCellSizeKm(rect(0.4, 0.4), { divisions: 10 })).toBeCloseTo(kmOf(0.4) / 10, 3);
  });
});

/** Rectangle of roughly w x h km around latitude -25. */
const kmRect = (w: number, h: number): PropertyPolygon => {
  const dx = w / kmOf(1, -25);
  const dy = h / distance(point([0, 0]), point([0, 1]), { units: "kilometers" });
  return {
    type: "Feature",
    properties: {},
    geometry: {
      type: "Polygon",
      coordinates: [[[-50, -25], [-50 + dx, -25], [-50 + dx, -25 + dy], [-50, -25 + dy], [-50, -25]]],
    },
  };
};

const cellCount = (property: PropertyPolygon) =>
  interpolate(featureCollection([point([-50, -25], { v: 1 })]), gridCellSizeKm(property), {
    gridType: "square",
    property: "v",
    units: "kilometers",
    bbox: bbox(property),
  }).features.length;

describe("gridCellSizeKm against the grid turf actually builds", () => {
  it.each([
    [1.51, 3],
    [1, 10],
    [10, 1],
    [100, 100],
  ])("never exceeds the cell cap (%s x %s km)", (w, h) => {
    const cells = cellCount(kmRect(w, h));
    expect(cells).toBeLessThanOrEqual(MAX_CELLS);
    expect(cells).toBeGreaterThan(0);
  });

  it.each([
    [1, 0.01],
    [0.01, 1],
  ])("still builds cells on a narrow property (%s x %s km)", (w, h) => {
    const cells = cellCount(kmRect(w, h));
    expect(cells).toBeGreaterThan(0);
    expect(cells).toBeLessThanOrEqual(MAX_CELLS);
  });
});
