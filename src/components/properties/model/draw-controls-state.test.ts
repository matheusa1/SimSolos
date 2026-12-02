import { describe, expect, it } from "vitest";
import { addVertex, closeDraw, EMPTY_DRAW } from "./draw-state";
import { drawControlsState } from "./draw-controls-state";
import type { Position } from "./geo-types";

const A: Position = [0, 0];
const B: Position = [0.01, 0];
const C: Position = [0.01, 0.01];

function drawn(...vertices: Position[]) {
  return vertices.reduce(addVertex, EMPTY_DRAW);
}

describe("drawControlsState", () => {
  it("CA18: only allows adding a vertex on an empty draft", () => {
    expect(drawControlsState(EMPTY_DRAW, false)).toEqual({
      canAddVertex: true,
      canUndo: false,
      canClear: false,
      canClose: false,
    });
  });

  it("CA18: keeps close disabled with fewer than 3 vertices", () => {
    expect(drawControlsState(drawn(A, B), false)).toMatchObject({ canUndo: true, canClear: true, canClose: false });
  });

  it("CA05: allows closing with 3 vertices", () => {
    expect(drawControlsState(drawn(A, B, C), false).canClose).toBe(true);
  });

  it("CA05: after closing only clear stays available to redraw", () => {
    expect(drawControlsState(closeDraw(drawn(A, B, C)), false)).toEqual({
      canAddVertex: false,
      canUndo: false,
      canClear: true,
      canClose: false,
    });
  });

  it("disables every control while the map is disabled", () => {
    expect(Object.values(drawControlsState(drawn(A, B, C), true)).every((enabled) => !enabled)).toBe(true);
  });
});
