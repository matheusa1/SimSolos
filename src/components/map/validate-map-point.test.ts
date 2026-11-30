import { describe, expect, it } from "vitest";
import { parseCoordinate, validateMapPoint } from "./validate-map-point";

describe("parseCoordinate", () => {
  it("accepts decimal values with a point or comma", () => {
    expect(parseCoordinate("-49.2733")).toBe(-49.2733);
    expect(parseCoordinate("-25,4284")).toBe(-25.4284);
  });

  it("rejects empty and non-numeric values", () => {
    expect(parseCoordinate(" ")).toBeNull();
    expect(parseCoordinate("Curitiba")).toBeNull();
    expect(parseCoordinate("1,2,3")).toBeNull();
  });
});

describe("validateMapPoint", () => {
  it("maps X to longitude and Y to latitude for the Curitiba example", () => {
    expect(validateMapPoint(" Talhão 1 ", "-49.2733", "-25.4284")).toEqual({
      ok: true,
      point: { x: -49.2733, y: -25.4284, name: "Talhão 1" },
    });
  });

  it("accepts the inclusive geographic limits", () => {
    expect(validateMapPoint("Oeste", "-180", "-90")).toEqual({
      ok: true,
      point: { x: -180, y: -90, name: "Oeste" },
    });
    expect(validateMapPoint("Leste", "180", "90")).toEqual({
      ok: true,
      point: { x: 180, y: 90, name: "Leste" },
    });
  });

  it("reports required fields and rejects coordinates outside their ranges", () => {
    expect(validateMapPoint("", "", "")).toEqual({
      ok: false,
      errors: { name: "required", x: "required", y: "required" },
    });
    expect(validateMapPoint("Ponto", "180.0001", "-90.0001")).toEqual({
      ok: false,
      errors: { x: "invalid", y: "invalid" },
    });
  });

  it("rejects malformed coordinates without returning a point", () => {
    expect(validateMapPoint("Ponto", "x", "-25.4")).toEqual({
      ok: false,
      errors: { x: "invalid" },
    });
  });
});
