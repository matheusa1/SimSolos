import { describe, expect, it } from "vitest";
import {
  addVertex,
  clearDraw,
  closeDraw,
  EMPTY_DRAW,
  hasSelfIntersection,
  toGeoJsonPolygon,
  undoVertex,
} from "./draw-state";
import type { Position } from "./geo-types";

const A: Position = [0, 0];
const B: Position = [0.01, 0];
const C: Position = [0.01, 0.01];
const D: Position = [0, 0.01];

function drawn(...vertices: Position[]) {
  return vertices.reduce(addVertex, EMPTY_DRAW);
}

describe("draw state", () => {
  it("CA05: adds vertices in order without mutating the previous state", () => {
    const one = drawn(A);
    const two = addVertex(one, B);
    expect(one.vertices).toEqual([A]);
    expect(two.vertices).toEqual([A, B]);
  });

  it("CA05: undo removes the last vertex and is safe when empty", () => {
    expect(undoVertex(drawn(A, B, C)).vertices).toEqual([A, B]);
    expect(undoVertex(EMPTY_DRAW)).toEqual(EMPTY_DRAW);
  });

  it("CA05: clear returns to the empty state so it can be redrawn", () => {
    const cleared = clearDraw();
    expect(cleared).toEqual(EMPTY_DRAW);
    expect(addVertex(cleared, D).vertices).toEqual([D]);
  });

  it("closes only with 3 or more vertices", () => {
    expect(closeDraw(drawn(A, B)).closed).toBe(false);
    expect(closeDraw(drawn(A, B, C)).closed).toBe(true);
  });

  it("ignores new vertices while closed", () => {
    const closed = closeDraw(drawn(A, B, C));
    expect(addVertex(closed, D)).toEqual(closed);
  });

  it("CA05: undo on a closed polygon keeps it closed while 3 or more vertices remain", () => {
    expect(undoVertex(closeDraw(drawn(A, B, C, D)))).toEqual({ vertices: [A, B, C], closed: true });
  });

  it("CA05: undo on a closed triangle reopens the draft", () => {
    expect(undoVertex(closeDraw(drawn(A, B, C)))).toEqual({ vertices: [A, B], closed: false });
  });

  it("builds a closed GeoJSON ring only for a closed draft", () => {
    expect(toGeoJsonPolygon(drawn(A, B, C))).toBeNull();
    expect(toGeoJsonPolygon(closeDraw(drawn(A, B)))).toBeNull();
    expect(toGeoJsonPolygon(closeDraw(drawn(A, B, C)))).toEqual({
      type: "Polygon",
      coordinates: [[A, B, C, A]],
    });
  });
});

describe("hasSelfIntersection", () => {
  it("is false for a simple polygon", () => {
    expect(hasSelfIntersection([A, B, C, D])).toBe(false);
  });

  it("is true for a bow-tie", () => {
    expect(hasSelfIntersection([A, C, B, D])).toBe(true);
  });

  it("ignores adjacent edges and drafts with fewer than 4 vertices", () => {
    expect(hasSelfIntersection([A, B, C])).toBe(false);
    expect(hasSelfIntersection([])).toBe(false);
  });

  it("treats the closing edge of a closed ring like any other edge", () => {
    expect(hasSelfIntersection([A, B, C, D, A])).toBe(false);
    expect(hasSelfIntersection([A, C, B, D, A])).toBe(true);
  });
});
