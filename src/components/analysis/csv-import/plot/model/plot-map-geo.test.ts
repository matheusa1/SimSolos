import { describe, expect, it } from "vitest";
import type { Position } from "./plot-geometry-types";
import { centerPoint, dropPoint, ringBounds, ringGeoJson } from "./plot-map-geo";

const RING: Position[] = [[-51.2, -24.1], [-51.0, -24.1], [-51.0, -24.3], [-51.2, -24.3], [-51.2, -24.1]];

describe("plot map geometry helpers", () => {
  it("wraps the ring as a GeoJSON polygon feature", () => {
    expect(ringGeoJson(RING).geometry).toEqual({ type: "Polygon", coordinates: [RING] });
  });

  it("CA02: bounds are the south-west and north-east corners of the ring", () => {
    expect(ringBounds(RING)).toEqual([[-51.2, -24.3], [-51.0, -24.1]]);
  });

  it("CA04: drops are unprojected relative to the canvas, not to the page", () => {
    const calls: [number, number][] = [];
    const map = { unproject: (point: [number, number]) => (calls.push(point), { lng: point[0] / 10, lat: point[1] / 10 }) };
    expect(dropPoint(map, { left: 100, top: 40 }, 150, 90)).toEqual([5, 5]);
    expect(calls).toEqual([[50, 50]]);
  });

  it("CA07: the center of the map is the lng/lat of its center, or null without a map", () => {
    expect(centerPoint({ getCenter: () => ({ lng: -51.1, lat: -24.2 }) })).toEqual([-51.1, -24.2]);
    expect(centerPoint(null)).toBeNull();
  });
});
