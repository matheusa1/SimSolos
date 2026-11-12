import { describe, expect, it } from "vitest";
import { calculationRules, interpretationRules, sources, type InterpretationRule } from "@/reference-data";
import {
  attributesWithoutRuleLabels,
  bibliography,
  calculationRuleRows,
  gypsumCriteriaItems,
  gypsumItems,
  interpretationRuleViews,
  limingItems,
  mainSourceCitation,
  nutrientTargetRows,
  productTables,
  shortCitations,
} from "./references-view-model";

const byId = <T extends { id: string }>(items: readonly T[], id: string): T => {
  const item = items.find((entry) => entry.id === id);
  if (!item) throw new Error(`Missing ${id}`);
  return item;
};

describe("citations", () => {
  it("should join short citations with semicolons", () => {
    expect(shortCitations(["teixeira-2017", "pauletti-motta-2019"])).toBe("TEIXEIRA et al. (2017); PAULETTI; MOTTA (2019)");
  });

  it("should expose the full citation of the main source", () => {
    expect(mainSourceCitation()).toMatch(/^PAULETTI, V\.; MOTTA, A\. C\. V\..*Paraná.*2019\.$/);
  });

  it("should list every source in the bibliography sorted by citation", () => {
    const entries = bibliography();
    expect(entries).toHaveLength(Object.keys(sources).length);
    const citations = entries.map((entry) => entry.citation);
    expect(citations).toEqual([...citations].sort((a, b) => a.localeCompare(b, "pt-BR")));
    expect(entries[0]?.id).toBe("brasil-lima-cravo-2020");
  });
});

describe("calculationRuleRows", () => {
  it("should produce one row per catalog rule in catalog order", () => {
    expect(calculationRuleRows().map((row) => row.id)).toEqual(calculationRules.map((rule) => rule.id));
  });

  it("should label a stoichiometric rule with its sources and no assumption", () => {
    expect(byId(calculationRuleRows(), "baseSum")).toEqual({
      id: "baseSum",
      label: "Soma de bases (SB)",
      formula: "SB = Ca²⁺ + Mg²⁺ + K⁺",
      sources: "TEIXEIRA et al. (2017); PAULETTI; MOTTA (2019)",
      pending: false,
      assumption: null,
    });
  });

  it("should mark rules needing review as pending", () => {
    expect(byId(calculationRuleRows(), "limingRequirement")).toMatchObject({
      label: "Necessidade de calagem",
      sources: "PAULETTI; MOTTA (2019)",
      pending: true,
      assumption: null,
    });
  });

  it("should translate the model assumption of a rule", () => {
    expect(byId(calculationRuleRows(), "limingSupply").assumption).toBe(
      "Aporte de Ca e Mg estimado considerando a fração reativa do corretivo no período igual ao PRNT (suposição do modelo).",
    );
  });
});

describe("interpretationRuleViews", () => {
  it("should produce one block per interpretation rule", () => {
    expect(interpretationRuleViews().map((view) => view.id)).toEqual(interpretationRules.map((rule) => rule.id));
  });

  it("should describe a clay-band rule with method, band, unit, sources and formatted intervals", () => {
    expect(byId(interpretationRuleViews(), "phosphorus-mehlich1-gt35lte60")).toEqual({
      id: "phosphorus-mehlich1-gt35lte60",
      attributeLabel: "Fósforo (P)",
      name: "Fósforo (P) — argila > 35% e ≤ 60%",
      editLabel: "Editar valores de Fósforo (P) — argila > 35% e ≤ 60%",
      methodLabel: "Mehlich-1",
      clayBandLabel: "> 35% e ≤ 60%",
      unitLabel: "mg/dm³",
      sources: "SOUSA; LOBATO (2004)",
      editable: true,
      customized: false,
      rows: [
        { classKey: "veryLow", status: "attention", interval: "≤ 3,0", pending: true },
        { classKey: "low", status: "attention", interval: "> 3,0 e ≤ 5,0", pending: true },
        { classKey: "medium", status: "adequate", interval: "> 5,0 e ≤ 8,0", pending: true },
        { classKey: "high", status: "adequate", interval: "> 8,0 e ≤ 12,0", pending: true },
        { classKey: "veryHigh", status: "adequate", interval: "> 12,0", pending: true },
      ],
    });
  });

  it("should leave the clay band empty for rules without that condition", () => {
    const ph = byId(interpretationRuleViews(), "ph-cacl2");
    expect(ph.unitLabel).toBe("—");
    expect(ph).toMatchObject({ attributeLabel: "pH em CaCl₂", methodLabel: "CaCl₂ 0,01 mol/L", clayBandLabel: null });
    expect(ph.rows.map((row) => row.interval)).toEqual(["≤ 4,3", "> 4,3 e ≤ 5,0", "> 5,0 e ≤ 5,5", "> 5,5 e ≤ 6,0", "> 6,0"]);
  });

  it("should label each phosphorus clay band", () => {
    const bands = interpretationRuleViews()
      .filter((view) => view.id.startsWith("phosphorus-"))
      .map((view) => view.clayBandLabel);
    expect(bands).toEqual(["≤ 15%", "> 15% e ≤ 35%", "> 35% e ≤ 60%", "> 60%"]);
  });

  it("should not offer editing for the clay rule", () => {
    expect(byId(interpretationRuleViews(), "clay").editable).toBe(false);
  });

  it("should show customized bounds without the pending mark", () => {
    const views = interpretationRuleViews({ "ph-cacl2": [4.5, 5, 5.5, 6] });
    const ph = byId(views, "ph-cacl2");
    expect(ph.customized).toBe(true);
    expect(ph.rows.map((row) => row.interval)).toEqual(["≤ 4,5", "> 4,5 e ≤ 5,0", "> 5,0 e ≤ 5,5", "> 5,5 e ≤ 6,0", "> 6,0"]);
    expect(ph.rows.every((row) => !row.pending)).toBe(true);
    expect(byId(views, "potassium")).toMatchObject({ customized: false });
    expect(byId(views, "potassium").rows.every((row) => row.pending)).toBe(true);
  });
});

describe("attributesWithoutRuleLabels", () => {
  it("should list sand and silt as accepted without an interpretation rule", () => {
    expect(attributesWithoutRuleLabels()).toEqual(["Areia", "Silte"]);
  });

  it("should drop an attribute once a rule covers it", () => {
    const phRule = byId(interpretationRules, "ph-cacl2");
    const sandRule: InterpretationRule = { ...phRule, id: "sand", attribute: "sand" };
    expect(attributesWithoutRuleLabels([...interpretationRules, sandRule])).toEqual(["Silte"]);
  });
});

describe("parameter tables", () => {
  it("should format the liming parameters", () => {
    expect(limingItems()).toEqual([
      { label: "Camada de referência", value: "20 cm" },
      { label: "Meta padrão de V%", value: "70,0%" },
      { label: "Tolerância de consistência entre Ca, Mg e Ca + Mg", value: "0,10 cmolc/dm³" },
    ]);
  });

  it("should list the P and K targets of every clay band", () => {
    expect(nutrientTargetRows()).toEqual([
      { clayBand: "≤ 15%", phosphorus: "22,0 mg/dm³", potassium: "0,30 cmolc/dm³" },
      { clayBand: "> 15% e ≤ 35%", phosphorus: "18,0 mg/dm³", potassium: "0,30 cmolc/dm³" },
      { clayBand: "> 35% e ≤ 60%", phosphorus: "10,0 mg/dm³", potassium: "0,30 cmolc/dm³" },
      { clayBand: "> 60%", phosphorus: "5,0 mg/dm³", potassium: "0,30 cmolc/dm³" },
    ]);
  });

  it("should format the gypsum parameters and subsoil criteria", () => {
    expect(gypsumItems()).toEqual([
      { label: "Fator de argila", value: "50 kg/ha por % de argila" },
      { label: "Teor de Ca de referência", value: "17,0%" },
    ]);
    expect(gypsumCriteriaItems()).toEqual([
      { label: "Ca²⁺ abaixo de", value: "0,50 cmolc/dm³" },
      { label: "Al³⁺ acima de", value: "0,50 cmolc/dm³" },
      { label: "m% acima de", value: "20,0%" },
    ]);
  });
});

describe("productTables", () => {
  it("should build one table per product kind with kind-specific columns", () => {
    const tables = productTables();
    expect(tables.map((table) => [table.kind, table.title, table.columns])).toEqual([
      ["lime", "Calcário", ["PRNT (%)", "CaO (%)", "MgO (%)"]],
      ["gypsum", "Gesso", ["Ca (%)", "S (%)"]],
      ["phosphorus", "Fontes de fósforo", ["P₂O₅ (%)", "Eficiência (%)"]],
      ["potassium", "Fontes de potássio", ["K₂O (%)", "Eficiência (%)"]],
    ]);
  });

  it("should list each product with its label and values in column order", () => {
    const [lime, gypsum, phosphorus, potassium] = productTables();
    expect(lime?.rows).toEqual([
      { id: "dolomiticLime", label: "Calcário dolomítico", values: ["85", "30", "18"] },
      { id: "calciticLime", label: "Calcário calcítico", values: ["90", "42", "4"] },
      { id: "magnesianLime", label: "Calcário magnesiano", values: ["78", "32", "12"] },
    ]);
    expect(gypsum?.rows[0]).toEqual({ id: "agriculturalGypsum", label: "Gesso agrícola", values: ["17", "14"] });
    expect(phosphorus?.rows[1]).toEqual({ id: "tripleSuperphosphate", label: "Superfosfato triplo", values: ["46", "30"] });
    expect(potassium?.rows[1]).toEqual({ id: "potassiumSulfate", label: "Sulfato de potássio", values: ["50", "70"] });
  });
});
