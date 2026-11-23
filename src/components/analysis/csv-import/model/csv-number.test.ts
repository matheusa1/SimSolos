import { describe, expect, it } from "vitest";
import { parseCsvNumber } from "./csv-number";

describe("parseCsvNumber", () => {
  it("CA03: accepts comma or dot decimals and surrounding spaces", () => {
    expect(parseCsvNumber("12,5")).toBe(12.5);
    expect(parseCsvNumber("12.5")).toBe(12.5);
    expect(parseCsvNumber(" 3 ")).toBe(3);
    expect(parseCsvNumber("0,0")).toBe(0);
  });

  it("accepts an optional sign", () => {
    expect(parseCsvNumber("-1,5")).toBe(-1.5);
    expect(parseCsvNumber("+2")).toBe(2);
  });

  it("returns null for empty, text and non-finite values", () => {
    for (const raw of ["", "  ", "abc", "NaN", "Infinity", "-Infinity", "1e5", "12 kg"]) {
      expect(parseCsvNumber(raw)).toBeNull();
    }
  });

  it("returns null for more than one decimal separator or thousands", () => {
    for (const raw of ["1.2.3", "1,2,3", "1.234,5", "1,234.5"]) {
      expect(parseCsvNumber(raw)).toBeNull();
    }
  });
});
