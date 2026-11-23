import { describe, expect, it } from "vitest";
import { suggestMapping } from "./mapping-suggest";

const picked = (headers: string[], delimiter: "," | ";") => {
  const m = suggestMapping(headers, delimiter);
  return Object.fromEntries(Object.entries(m.columns).map(([k, v]) => [k, v.header]));
};

describe("suggestMapping", () => {
  it("CA05: maps file A headers", () => {
    const headers = "Ponto;Argila;P;MO;pH;Al;HAl;Ca;Mg;K".split(";");
    expect(picked(headers, ";")).toEqual({
      identification: "Ponto", clayPercent: "Argila", phosphorus: "P", organicMatter: "MO",
      phCaCl2: "pH", aluminum: "Al", potentialAcidity: "HAl", calcium: "Ca", magnesium: "Mg", potassium: "K",
    });
  });
  it("CA05: maps file B headers with carbon and Ca+Mg", () => {
    const m = picked("Ponto,Clay,P,C,pH,Al,HAl,Ca,Mg,CaMg,K".split(","), ",");
    expect(m.carbon).toBe("C");
    expect(m.calciumPlusMagnesium).toBe("CaMg");
    expect(m.clayPercent).toBe("Clay");
    expect(Object.keys(m)).toHaveLength(11);
  });
  it("CA05: handles accents, spaces, punctuation and unit parentheses", () => {
    const headers = ["Fósforo (mg/dm³)", "Matéria orgânica", "Alumínio", "H+Al", "Cálcio", "Ca+Mg", "pH CaCl2"];
    expect(picked(headers, ";")).toEqual({
      phosphorus: "Fósforo (mg/dm³)", organicMatter: "Matéria orgânica", aluminum: "Alumínio",
      potentialAcidity: "H+Al", calcium: "Cálcio", calciumPlusMagnesium: "Ca+Mg", phCaCl2: "pH CaCl2",
    });
  });
  it("uses the first matching header per element and each header once", () => {
    expect(picked(["Argila", "Clay", "Areia"], ",")).toEqual({ clayPercent: "Argila", sandPercent: "Areia" });
  });
  it("uses default units and keeps the delimiter", () => {
    expect(suggestMapping(["K"], ";")).toEqual({
      delimiter: ";",
      columns: { potassium: { header: "K", unit: "cmolc/dm3" } },
    });
  });
  it("ignores unknown headers", () => {
    expect(suggestMapping(["xyz"], ",").columns).toEqual({});
  });
});
