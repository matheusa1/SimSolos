import { describe, expect, it } from "vitest";
import { addVertex, closeDraw, EMPTY_DRAW } from "./draw-state";
import { drawSummary } from "./draw-summary";
import type { Position } from "./geo-types";

const SQUARE: Position[] = [
  [0, 0],
  [0.009, 0],
  [0.009, 0.009],
  [0, 0.009],
];
const BOW_TIE: Position[] = [
  [0, 0],
  [0.009, 0.009],
  [0.009, 0],
  [0, 0.009],
];

function drawn(vertices: Position[]) {
  return vertices.reduce(addVertex, EMPTY_DRAW);
}

describe("drawSummary", () => {
  it("is empty without vertices", () => {
    expect(drawSummary(EMPTY_DRAW)).toMatchObject({
      status: "empty",
      vertexCount: 0,
      closed: false,
      areaHectares: 0,
      areaDisplay: 0,
    });
  });

  it("is tooFewVertices with 1 or 2 vertices", () => {
    expect(drawSummary(drawn(SQUARE.slice(0, 2))).status).toBe("tooFewVertices");
  });

  it("CA18: announces vertex count and area while drawing", () => {
    const summary = drawSummary(drawn(SQUARE));
    expect(summary.status).toBe("drawing");
    expect(summary.vertexCount).toBe(4);
    expect(summary.areaDisplay).toBe(Math.round(summary.areaHectares * 100) / 100);
    expect(summary.areaHectares).toBeGreaterThan(98);
  });

  it("CA18: reports closed with the same area", () => {
    const summary = drawSummary(closeDraw(drawn(SQUARE)));
    expect(summary).toMatchObject({ status: "closed", closed: true, vertexCount: 4 });
    expect(summary.areaDisplay).toBeCloseTo(100, 0);
  });

  it("flags self-intersection with priority over drawing and closed", () => {
    const open = drawSummary(drawn(BOW_TIE));
    expect(open).toMatchObject({ status: "selfIntersecting", selfIntersecting: true });
    expect(drawSummary(closeDraw(drawn(BOW_TIE))).status).toBe("selfIntersecting");
  });
});
