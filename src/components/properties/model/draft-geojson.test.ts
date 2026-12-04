import { describe, expect, it } from "vitest";
import { addVertex, closeDraw, EMPTY_DRAW } from "./draw-state";
import { draftGeoJson } from "./draft-geojson";
import type { Position } from "./geo-types";

const A: Position = [0, 0];
const B: Position = [0.01, 0];
const C: Position = [0.01, 0.01];

function drawn(...vertices: Position[]) {
  return vertices.reduce(addVertex, EMPTY_DRAW);
}

describe("draftGeoJson", () => {
  it("is an empty collection without vertices", () => {
    expect(draftGeoJson(EMPTY_DRAW)).toEqual({ type: "FeatureCollection", features: [] });
  });

  it("has no outline for a single vertex", () => {
    expect(draftGeoJson(drawn(A)).features).toEqual([]);
  });

  it("CA05: draws the open draft as a line through the vertices", () => {
    const [feature] = draftGeoJson(drawn(A, B, C)).features;
    expect(feature?.geometry).toEqual({ type: "LineString", coordinates: [A, B, C] });
  });

  it("CA05: draws the closed draft as a polygon with a closed ring", () => {
    const [feature] = draftGeoJson(closeDraw(drawn(A, B, C))).features;
    expect(feature?.geometry).toEqual({ type: "Polygon", coordinates: [[A, B, C, A]] });
  });
});
