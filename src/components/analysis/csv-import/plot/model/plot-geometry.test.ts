import { describe, expect, it } from "vitest";

import type { Position } from "./plot-geometry-types";
import { isInsidePolygon } from "./plot-geometry";
import { nudgePoint, type MapProjection } from "./plot-nudge";
import { placementOutcome } from "./plot-placement";

const open: Position[] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];
const closed: Position[] = [...open, [0, 0]];
// U shape: notch open at the top between x=4 and x=6
const concave: Position[] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [6, 10],
  [6, 4],
  [4, 4],
  [4, 10],
  [0, 10],
];

describe("CA06: isInsidePolygon", () => {
  it.each([[open], [closed]])("returns true for an inner point", (ring) => {
    expect(isInsidePolygon([5, 5], ring)).toBe(true);
  });
  it("returns false for an outside point", () => {
    expect(isInsidePolygon([11, 5], closed)).toBe(false);
    expect(isInsidePolygon([5, -1], open)).toBe(false);
  });
  it("counts the edge as inside", () => {
    expect(isInsidePolygon([5, 0], closed)).toBe(true);
    expect(isInsidePolygon([10, 7], open)).toBe(true);
  });
  it("counts a vertex as inside", () => {
    expect(isInsidePolygon([0, 0], closed)).toBe(true);
    expect(isInsidePolygon([10, 10], open)).toBe(true);
  });
  it("returns false inside the concave notch", () => {
    expect(isInsidePolygon([5, 7], concave)).toBe(false);
    expect(isInsidePolygon([2, 7], concave)).toBe(true);
  });
  it("returns false for a degenerate ring", () => {
    expect(isInsidePolygon([0, 0], [])).toBe(false);
  });
});

describe("CA07: placementOutcome", () => {
  it("accepts a point inside", () => {
    expect(placementOutcome([5, 5], closed)).toEqual({ ok: true, point: [5, 5] });
  });
  it("rejects a point outside", () => {
    expect(placementOutcome([20, 5], closed)).toEqual({ ok: false, reason: "outside" });
  });
});

describe("CA07: nudge", () => {
  // 10 screen pixels per degree; screen y grows downwards and is not linear in latitude, as in Mercator
  const projection: MapProjection = {
    project: ([lng, lat]) => ({ x: lng * 10, y: -(lat ** 2) * 10 }),
    unproject: ([x, y]) => ({ lng: x / 10, lat: Math.sqrt(-y / 10) }),
  };

  it.each([
    ["up", 5, Math.sqrt(25.8)],
    ["down", 5, Math.sqrt(24.2)],
    ["left", 4.2, 5],
    ["right", 5.8, 5],
  ] as const)("moves %s by 8 screen pixels", (direction, lng, lat) => {
    const moved = nudgePoint([5, 5], direction, projection);
    expect(moved[0]).toBeCloseTo(lng);
    expect(moved[1]).toBeCloseTo(lat);
  });
});
