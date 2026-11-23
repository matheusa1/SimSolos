import { describe, expect, it } from "vitest";
import { emptyMapping, setColumn } from "./mapping-columns";
import { missingRequired } from "./required-fields";
import type { ColumnMapping, MappingElement } from "./mapping-types";

const mapped = (elements: MappingElement[]): ColumnMapping =>
  elements.reduce((m, e) => setColumn(m, e, e), emptyMapping(";"));

const ALL: MappingElement[] = [
  "clayPercent", "phosphorus", "organicMatter", "phCaCl2", "aluminum",
  "potentialAcidity", "potassium", "calcium", "magnesium",
];

describe("missingRequired", () => {
  it("CA09: nothing is missing when everything is mapped or derivable", () => {
    expect(missingRequired(mapped(ALL))).toEqual([]);
  });
  it("CA09: lists elements with no column and no derivation", () => {
    expect(missingRequired(mapped(["phosphorus"]))).toEqual([
      "clayPercent", "carbon", "phCaCl2", "aluminum", "potentialAcidity", "potassium", "calciumMagnesium",
    ]);
  });
  it("CA09: carbon column alone is enough and calcium needs two of three", () => {
    const base = ALL.filter((e) => e !== "organicMatter" && e !== "magnesium");
    expect(missingRequired(mapped([...base, "carbon"]))).toEqual(["calciumMagnesium"]);
    expect(missingRequired(mapped([...base, "carbon", "calciumPlusMagnesium"]))).toEqual([]);
  });
});
