import { describe, expect, it } from "vitest";
import { columnIndexOf, defaultUnitOf, emptyMapping, setColumn, setUnit } from "./mapping-columns";
import { MAPPING_ELEMENTS } from "./mapping-types";

describe("mapping elements", () => {
  it("CA05: lists the 14 elements in order", () => {
    expect(MAPPING_ELEMENTS).toHaveLength(14);
    expect(MAPPING_ELEMENTS[0]).toBe("identification");
    expect(MAPPING_ELEMENTS[13]).toBe("potassium");
  });
  it("uses the first accepted unit as default", () => {
    expect(defaultUnitOf("calcium")).toBe("cmolc/dm3");
    expect(defaultUnitOf("clayPercent")).toBe("percent");
    expect(defaultUnitOf("carbon")).toBe("g/dm3");
    expect(defaultUnitOf("phCaCl2")).toBe("none");
  });
});

describe("mapping edits", () => {
  it("creates an empty mapping", () => {
    expect(emptyMapping(";")).toEqual({ delimiter: ";", columns: {} });
  });
  it("CA05: picks a column with the default unit", () => {
    const m = setColumn(emptyMapping(","), "calcium", "Ca");
    expect(m.columns.calcium).toEqual({ header: "Ca", unit: "cmolc/dm3" });
  });
  it("keeps the current unit when changing column", () => {
    let m = setColumn(emptyMapping(","), "calcium", "Ca");
    m = setUnit(m, "calcium", "mmolc/dm3");
    m = setColumn(m, "calcium", "Ca2");
    expect(m.columns.calcium).toEqual({ header: "Ca2", unit: "mmolc/dm3" });
  });
  it("resets to default when the given unit is not accepted", () => {
    const m = setColumn(emptyMapping(","), "calcium", "Ca", "mg/dm3");
    expect(m.columns.calcium?.unit).toBe("cmolc/dm3");
  });
  it("CA05: null means do not inform", () => {
    const m = setColumn(setColumn(emptyMapping(","), "calcium", "Ca"), "calcium", null);
    expect(m.columns.calcium).toBeUndefined();
  });
  it("CA06: sets a valid unit and rejects an invalid one", () => {
    const m = setColumn(emptyMapping(","), "potassium", "K");
    expect(setUnit(m, "potassium", "mg/dm3").columns.potassium?.unit).toBe("mg/dm3");
    expect(setUnit(m, "potassium", "percent")).toBe(m);
    expect(setUnit(emptyMapping(","), "potassium", "mg/dm3").columns.potassium).toBeUndefined();
  });
  it("finds the first column index by header", () => {
    expect(columnIndexOf(["a", "b", "b"], "b")).toBe(1);
    expect(columnIndexOf(["a"], "z")).toBe(-1);
  });
});
