import { describe, expect, it } from "vitest";
import distance from "@turf/distance";
import { point } from "@turf/helpers";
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
