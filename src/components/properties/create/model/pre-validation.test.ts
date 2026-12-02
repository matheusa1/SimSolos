import { describe, expect, it } from "vitest";
import { EMPTY_DRAW } from "@/components/properties/model/draw-state";
import { BOW_TIE, CLOSED_SQUARE, VALID_VALUES } from "./fixtures";
import { preValidate } from "./pre-validation";

describe("preValidate", () => {
  it("accepts a named property with a closed polygon", () => {
    expect(preValidate(VALID_VALUES, CLOSED_SQUARE)).toEqual({});
  });

  it("CA08: a blank or whitespace name is required", () => {
    expect(preValidate({ ...VALID_VALUES, name: "   " }, CLOSED_SQUARE)).toEqual({ name: ["name.required"] });
  });

  it("CA07: no drawing is polygon.required", () => {
    expect(preValidate(VALID_VALUES, EMPTY_DRAW)).toEqual({ polygon: ["polygon.required"] });
  });

  it("CA07: fewer than 3 vertices is polygon.tooFewVertices", () => {
    const draw = { vertices: [[0, 0], [1, 1]] as [number, number][], closed: false };
    expect(preValidate(VALID_VALUES, draw)).toEqual({ polygon: ["polygon.tooFewVertices"] });
  });

  it("an open draft with 3 or more vertices is polygon.notClosed", () => {
    const draw = { ...CLOSED_SQUARE, closed: false };
    expect(preValidate(VALID_VALUES, draw)).toEqual({ polygon: ["polygon.notClosed"] });
  });

  it("CA07: crossing edges are polygon.selfIntersecting", () => {
    expect(preValidate(VALID_VALUES, BOW_TIE)).toEqual({ polygon: ["polygon.selfIntersecting"] });
  });

  it("reports the name and the polygon together", () => {
    expect(Object.keys(preValidate({ ...VALID_VALUES, name: "" }, EMPTY_DRAW))).toEqual(["name", "polygon"]);
  });
});
