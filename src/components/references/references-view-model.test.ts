import { describe, expect, it } from "vitest";
import { calculationRules, interpretationRules, sources, type InterpretationRule } from "@/reference-data";
import {
  attributesWithoutRuleLabels,
  bibliography,
  calculationRuleRows,
  gypsumCriteriaItems,
  gypsumItems,
  interpretationTableViews,
  limingItems,
  mainSourceCitation,
  nutrientTargetRows,
  organicMatterItems,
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

describe("interpretationTableViews", () => {
  it("should produce one table per attribute, clay-band tables first, then in rule order", () => {
    expect(interpretationTableViews().map((view) => view.id)).toEqual([
      "phosphorus",
      "phCaCl2",
      "potassium",
      "calcium",
      "magnesium",
      "carbon",
      "aluminum",
      "potentialAcidity",
      "baseSaturation",
      "aluminumSaturation",
      "clay",
    ]);
  });

  it("should merge the phosphorus clay bands into one table with a column per band", () => {
    const phosphorus = byId(interpretationTableViews(), "phosphorus");
    expect(phosphorus).toMatchObject({
      attributeLabel: "Fósforo (P)",
      editLabel: "Editar valores de Fósforo (P)",
      methodLabel: "Mehlich-1",
      unitLabel: "mg/dm³",
      sources: "SOUSA; LOBATO (2004)",
      byClayBand: true,
      editable: true,
      customized: false,
    });
    expect(phosphorus.columns).toEqual([
      { ruleId: "phosphorus-mehlich1-lte15", label: "≤ 15%" },
      { ruleId: "phosphorus-mehlich1-gt15lte35", label: "> 15% e ≤ 35%" },
      { ruleId: "phosphorus-mehlich1-gt35lte60", label: "> 35% e ≤ 60%" },
      { ruleId: "phosphorus-mehlich1-gt60", label: "> 60%" },
    ]);
    expect(phosphorus.rows[1]).toEqual({
      classKey: "low",
      status: "attention",
      cells: [
        { interval: "> 6,0 e ≤ 12,0", pending: true },
        { interval: "> 5,0 e ≤ 10,0", pending: true },
        { interval: "> 3,0 e ≤ 5,0", pending: true },
        { interval: "> 2,0 e ≤ 3,0", pending: true },
      ],
    });
  });

  it("should keep a single column for attributes without a clay band", () => {
    const ph = byId(interpretationTableViews(), "phCaCl2");
    expect(ph.unitLabel).toBe("—");
    expect(ph).toMatchObject({ attributeLabel: "pH em CaCl₂", methodLabel: "CaCl₂ 0,01 mol/L", byClayBand: false });
    expect(ph.columns).toEqual([{ ruleId: "ph-cacl2", label: null }]);
    expect(ph.rows.map((row) => row.cells[0]?.interval)).toEqual([
      "≤ 4,3",
      "> 4,3 e ≤ 5,0",
      "> 5,0 e ≤ 5,5",
      "> 5,5 e ≤ 6,0",
      "> 6,0",
    ]);
  });

  it("should not offer editing for the clay table", () => {
    expect(byId(interpretationTableViews(), "clay").editable).toBe(false);
  });

  it("should show customized bounds without the pending mark, column by column", () => {
    const views = interpretationTableViews({ "ph-cacl2": [4.5, 5, 5.5, 6], "phosphorus-mehlich1-gt60": [2, 3, 4, 7] });
    const ph = byId(views, "phCaCl2");
    expect(ph.customized).toBe(true);
    expect(ph.rows[0]?.cells[0]).toEqual({ interval: "≤ 4,5", pending: false });
    const phosphorus = byId(views, "phosphorus");
    expect(phosphorus.customized).toBe(true);
    expect(phosphorus.rows[4]?.cells.map((cell) => cell.pending)).toEqual([true, true, true, false]);
    expect(phosphorus.rows[4]?.cells[3]?.interval).toBe("> 7,0");
    expect(byId(views, "potassium").customized).toBe(false);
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
      { label: "Fator de argila (Sousa & Lobato)", value: "50 kg/ha por % de argila" },
      { label: "Fator de argila (Raij et al.)", value: "60 kg/ha por % de argila" },
      { label: "Saturação por Ca desejada na CTCe (fração)", value: "0,6" },
      { label: "Fator da saturação por Ca", value: "6,4 t/ha por cmolc/dm³" },
      { label: "Teor de Ca de referência", value: "17,0%" },
    ]);
    expect(gypsumCriteriaItems()).toEqual([
      { label: "Ca²⁺ abaixo de", value: "0,50 cmolc/dm³" },
      { label: "Al³⁺ acima de", value: "0,50 cmolc/dm³" },
      { label: "m% acima de", value: "20,0%" },
    ]);
  });
});

describe("organic matter parameters", () => {
  it("CA07: should show the Van Bemmelen factor with its source", () => {
    expect(organicMatterItems()).toEqual([
      { label: "Fator de Van Bemmelen (C = MO ÷ fator)", value: "1,724" },
      { label: "Fonte", value: "TEIXEIRA et al. (2017)" },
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
