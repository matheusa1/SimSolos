import { describe, expect, it } from "vitest";
import type { Position } from "./geo-types";
import { polygonAreaHectares } from "./polygon-area";

function square(lon: number, lat: number, size: number): Position[] {
  return [
    [lon, lat],
    [lon + size, lat],
    [lon + size, lat + size],
    [lon, lat + size],
  ];
}

describe("polygonAreaHectares", () => {
  it("CA05: a 0.009 degree square at the equator is about 100 ha", () => {
    const area = polygonAreaHectares(square(0, 0, 0.009));
    expect(Math.abs(area - 100) / 100).toBeLessThan(0.02);
  });

  it("is smaller at Cascavel latitude than at the equator", () => {
    const cascavel = polygonAreaHectares(square(-53.45, -24.95, 0.009));
    expect(cascavel).toBeLessThan(polygonAreaHectares(square(0, 0, 0.009)));
    expect(cascavel).toBeGreaterThan(80);
  });

  it("gives the same area for open and closed rings", () => {
    const open = square(0, 0, 0.009);
    expect(polygonAreaHectares([...open, ...open.slice(0, 1)])).toBeCloseTo(polygonAreaHectares(open), 6);
  });

  it("is never negative, whatever the winding order", () => {
    const reversed = square(0, 0, 0.009).reverse();
    expect(polygonAreaHectares(reversed)).toBeGreaterThan(0);
  });

  it("is 0 with fewer than 3 vertices", () => {
    expect(polygonAreaHectares([])).toBe(0);
    expect(polygonAreaHectares([[0, 0], [1, 1]])).toBe(0);
  });
});
