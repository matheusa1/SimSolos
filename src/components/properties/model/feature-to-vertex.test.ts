import { describe, expect, it } from "vitest";
import { featureToVertex } from "./feature-to-vertex";

function feature(geometry: { type: string; coordinates: unknown }) {
  return { type: "Feature", id: "1", properties: { mode: "point" }, geometry };
}

describe("featureToVertex", () => {
  it("CA05: turns a clicked terra-draw point into a [lng, lat] vertex", () => {
    expect(featureToVertex(feature({ type: "Point", coordinates: [-51.5, -24.5] }))).toEqual([-51.5, -24.5]);
  });

  it("drops extra dimensions such as altitude", () => {
    expect(featureToVertex(feature({ type: "Point", coordinates: [-51.5, -24.5, 900] }))).toEqual([-51.5, -24.5]);
  });

  it("ignores missing features and other geometries", () => {
    expect(featureToVertex(undefined)).toBeNull();
    expect(featureToVertex(feature({ type: "LineString", coordinates: [[0, 0], [1, 1]] }))).toBeNull();
  });

  it("ignores coordinates that are not finite numbers", () => {
    expect(featureToVertex(feature({ type: "Point", coordinates: [Number.NaN, 0] }))).toBeNull();
    expect(featureToVertex(feature({ type: "Point", coordinates: [0] }))).toBeNull();
  });
});
