import { describe, expect, it } from "vitest";
import { buildSamples } from "./build-samples";
import { buildCsvTable } from "./csv-table";
import { setColumn, setUnit } from "./mapping-columns";
import { suggestMapping } from "./mapping-suggest";
import type { ColumnMapping } from "./mapping-types";
import type { Sample } from "./sample-types";
import { missingRequired } from "./required-fields";

const FILE_A = [
  "Ponto;Argila;P;MO;pH;Al;HAl;Ca;Mg;K",
  "P1;40;12,5;30;5,1;0,2;4,5;3,2;1,1;0,25",
  "P2;55;3,0;20;4,6;0,8;6,0;1,5;0,6;0,10",
  "P3;25;8;18;5,5;0,0;3,0;2,5;0,9;0,30",
].join("\n");
const HEADER_B = "Ponto,Clay,P,C,pH,Al,HAl,Ca,Mg,CaMg,K";

function run(text: string, delimiter: "," | ";", adjust: (m: ColumnMapping) => ColumnMapping = (m) => m) {
  const table = buildCsvTable(text, delimiter);
  const mapping = adjust(suggestMapping(table.headers, delimiter));
  return { samples: buildSamples(table, mapping), mapping };
}

describe("buildSamples", () => {
  it("CA07/CA08: file A derives carbon from organic matter and Ca+Mg", () => {
    const { samples } = run(FILE_A, ";");
    const [p1, p2] = samples as [Sample, Sample, Sample];
    expect(samples).toHaveLength(3);
    expect(p1.name).toBe("P1");
    expect(p1.values.carbon).toBe("17,4013921114");
    expect(p1.values.calciumPlusMagnesium).toBe("4,3");
    expect(p1.values.phosphorus).toBe("12,5");
    expect(p1.calculated).toEqual(["carbon", "calciumPlusMagnesium"]);
    expect(p1.status).toBe("ok");
    expect(p2.values.carbon).toBe("11,6009280742");
    expect(new Set(samples.map((s) => s.id)).size).toBe(3);
  });

  it("CA08: with all three Ca, Mg and Ca+Mg nothing is calculated", () => {
    const { samples } = run(`${HEADER_B}\nP1,40,12,17,5,0.2,4,3,1,4.1,0.2`, ",");
    expect(samples[0]!.calculated).toEqual([]);
    expect(samples[0]!.values.calciumPlusMagnesium).toBe("4,1");
    expect(samples[0]!.status).toBe("ok");
  });

  it("CA08: Mg and Ca+Mg calculate calcium", () => {
    const { samples } = run(`${HEADER_B}\nP1,40,12,17,5,0.2,4,,1.1,4.3,0.2`, ",");
    expect(samples[0]!.values.calcium).toBe("3,2");
    expect(samples[0]!.calculated).toEqual(["calcium"]);
  });

  it("CA03: does not round the derived Ca, Mg or Ca+Mg term to four decimals", () => {
    const { samples } = run(`${HEADER_B}\nP1,40,12,17,5,0.2,4,,1,3.123456,0.2`, ",");
    expect(samples[0]!.values.calcium).toBe("2,123456");
  });

  it("CA08: negative derived value is not filled", () => {
    const { samples } = run(`${HEADER_B}\nP1,40,12,17,5,0.2,4,,5,4,0.2`, ",");
    expect(samples[0]!.values.calcium).toBe("");
    expect(samples[0]!.calculated).toEqual([]);
  });

  it("CA06: mmolc/dm3 is converted before use", () => {
    const { samples } = run(`${HEADER_B}\nP1,40,12,17,5,0.2,4,3.2,1.1,,0.2`, ",", (m) => setUnit(m, "calcium", "mmolc/dm3"));
    expect(samples[0]!.values.calcium).toBe("0,32");
  });

  it("CA06: organic matter in percent becomes g/dm3 before the carbon derivation", () => {
    const text = "Ponto;Argila;P;MO;pH;Al;HAl;Ca;Mg;K\nP1;40;12;3;5;0,2;4;3;1;0,2";
    const { samples } = run(text, ";", (m) => setUnit(m, "organicMatter", "percent"));
    expect(samples[0]!.values.carbon).toBe("17,4013921114");
  });

  it("CA07: informed carbon prevails over organic matter", () => {
    const { samples } = run("Ponto;Argila;P;C;MO;pH;Al;HAl;Ca;Mg;K\nP1;40;12;9;30;5;0,2;4;3;1;0,2", ";");
    expect(samples[0]!.values.carbon).toBe("9");
    expect(samples[0]!.calculated).toEqual(["calciumPlusMagnesium"]);
  });

  it("CA09: no aluminum column makes every sample incomplete", () => {
    const { samples, mapping } = run(FILE_A, ";", (m) => setColumn(m, "aluminum", null));
    expect(missingRequired(mapping)).toContain("aluminum");
    expect(samples.map((s) => s.status)).toEqual(["incomplete", "incomplete", "incomplete"]);
  });

  it("CA10: non numeric text is kept and marks error", () => {
    const { samples } = run(FILE_A.replace("P2;55", "P2;abc"), ";");
    expect(samples[1]!.values.clayPercent).toBe("abc");
    expect(samples[1]!.status).toBe("error");
    expect(samples[0]!.status).toBe("ok");
  });

  it("CA10: value outside the form bounds is an error", () => {
    const { samples } = run(FILE_A.replace("P2;55", "P2;150"), ";");
    expect(samples[1]!.values.clayPercent).toBe("150");
    expect(samples[1]!.status).toBe("error");
  });

  it("CA10: an empty cell of a required field is incomplete, not error", () => {
    const { samples } = run(FILE_A.replace("P2;55", "P2;"), ";");
    expect(samples[1]!.status).toBe("incomplete");
  });

  it("CA20: empty identification cell becomes Amostra N by row position", () => {
    const { samples } = run(FILE_A.replace("P2;", ";"), ";");
    expect(samples.map((s) => s.name)).toEqual(["P1", "Amostra 2", "P3"]);
  });

  it("CA20: without identification column samples are Amostra 1..N", () => {
    const { samples } = run(FILE_A, ";", (m) => setColumn(m, "identification", null));
    expect(samples.map((s) => s.name)).toEqual(["Amostra 1", "Amostra 2", "Amostra 3"]);
  });

  it("uses the mapped potassium unit and treats a missing header as unmapped", () => {
    const { samples } = run(FILE_A, ";", (m) => setUnit(m, "potassium", "mg/dm3"));
    expect(samples[0]!.values.potassiumUnit).toBe("mg/dm3");
    const table = buildCsvTable(FILE_A, ";");
    const mapping = setColumn(suggestMapping(table.headers, ";"), "aluminum", "Inexistente");
    expect(buildSamples(table, mapping)[0]!.values.aluminum).toBe("");
  });
  it("RNF06: keeps every decimal of an imported value and of a converted one", () => {
    const text = "Ponto;Argila;P;MO;pH;Al;HAl;Ca;Mg;K\nP1;40;12,5;30;5,12345;0,2;4,5;3,2;1,1;0,25";
    const { samples } = run(text, ";", (m) => setUnit(m, "calcium", "mmolc/dm3"));
    expect(samples[0]!.values.phCaCl2).toBe("5,12345");
    expect(samples[0]!.values.calcium).toBe("0,32");
  });

  it("does not derive carbon or Ca+Mg from negative inputs", () => {
    const text = "Ponto;Argila;P;MO;pH;Al;HAl;Ca;Mg;K\nP1;40;12,5;-30;5,1;0,2;4,5;-3,2;1,1;0,25";
    const { samples } = run(text, ";");
    expect(samples[0]!.values.carbon).toBe("");
    expect(samples[0]!.values.calciumPlusMagnesium).toBe("");
    expect(samples[0]!.calculated).toEqual([]);
  });
});
