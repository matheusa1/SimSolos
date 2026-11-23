import { describe, expect, it } from "vitest";
import { formatPrecise } from "./format-precise";

describe("formatPrecise", () => {
  it("keeps all significant decimals of an imported value", () => {
    expect(formatPrecise(0.12345)).toBe("0,12345");
  });

  it("removes floating point noise from conversions", () => {
    expect(formatPrecise(3.2 / 10)).toBe("0,32");
  });

  it("writes integers and large values without decimals or grouping", () => {
    expect(formatPrecise(1500)).toBe("1500");
    expect(formatPrecise(0)).toBe("0");
  });

  it("keeps the sign of negative values", () => {
    expect(formatPrecise(-1.5)).toBe("-1,5");
  });
});
