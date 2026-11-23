import { describe, expect, it } from "vitest";
import { convertToFormUnit, potassiumFormUnit } from "./mapping-convert";

describe("convertToFormUnit", () => {
  it("CA06: converts mmolc/dm3 to cmolc/dm3", () => {
    expect(convertToFormUnit("calcium", "mmolc/dm3", 3.2)).toBeCloseTo(0.32, 10);
  });
  it("CA06: converts g/kg to percent for clay", () => {
    expect(convertToFormUnit("clayPercent", "g/kg", 40)).toBe(4);
  });
  it("CA06: keeps percent for sand and silt", () => {
    expect(convertToFormUnit("sandPercent", "percent", 12)).toBe(12);
  });
  it("CA06: converts percent to g/dm3 for organic matter", () => {
    expect(convertToFormUnit("organicMatter", "percent", 3)).toBe(30);
  });
  it("CA06: treats g/kg as g/dm3 for carbon", () => {
    expect(convertToFormUnit("carbon", "g/kg", 12)).toBe(12);
    expect(convertToFormUnit("carbon", "g/dm3", 12)).toBe(12);
  });
  it("CA06: keeps potassium in mg/dm3 and converts mmolc", () => {
    expect(convertToFormUnit("potassium", "mg/dm3", 80)).toBe(80);
    expect(convertToFormUnit("potassium", "mmolc/dm3", 2)).toBeCloseTo(0.2, 10);
  });
  it("keeps values for elements without conversion", () => {
    expect(convertToFormUnit("phosphorus", "mg/dm3", 7.5)).toBe(7.5);
    expect(convertToFormUnit("phCaCl2", "none", 5.1)).toBe(5.1);
  });
});

describe("potassiumFormUnit", () => {
  it("maps units to the form potassium unit", () => {
    expect(potassiumFormUnit("mg/dm3")).toBe("mg/dm3");
    expect(potassiumFormUnit("cmolc/dm3")).toBe("cmolc/dm3");
    expect(potassiumFormUnit("mmolc/dm3")).toBe("cmolc/dm3");
  });
});
