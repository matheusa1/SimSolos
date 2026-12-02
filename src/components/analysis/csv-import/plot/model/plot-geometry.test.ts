import { describe, expect, it } from "vitest";

import type { Position } from "./plot-geometry-types";
import { isInsidePolygon } from "./plot-geometry";
import { nudgePoint, nudgeStep } from "./plot-nudge";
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
  it.each([
    ["up", [5, 6]],
    ["down", [5, 4]],
    ["left", [4, 5]],
    ["right", [6, 5]],
  ] as const)("moves %s", (dir, expected) => {
    expect(nudgePoint([5, 5], dir, 1)).toEqual(expected);
  });
  it("decreases the step as zoom grows", () => {
    expect(nudgeStep(10)).toBeGreaterThan(nudgeStep(11));
    expect(nudgeStep(11)).toBeGreaterThan(nudgeStep(18));
    expect(nudgeStep(0)).toBeCloseTo((360 / 256) * 8);
  });
});
