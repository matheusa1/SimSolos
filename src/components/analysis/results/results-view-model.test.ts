import { describe, expect, it } from "vitest";
import { defaultCorrectionConfig } from "@/server/analysis/defaults";
import { interpretAnalysis, type AnalysisResult } from "@/server/analysis/interpret-analysis";
import {
  attributeLabel,
  chartValueFormatter,
  classificationRows,
  customizedRulesText,
  clayBandText,
  comparisonCharts,
  comparisonRows,
  correctionItems,
  filterClassificationRows,
  hasNonClassifiable,
  indicatorCards,
  normalizeSearchText,
  outOfTargetChips,
} from "./results-view-model";

const mockInput = {
  clayBand: "gt35lte60",
  clayPercent: "42",
  sandPercent: "28",
  siltPercent: "30",
  phosphorus: "6,4",
  carbon: "21",
  phCaCl2: "4,8",
  aluminum: "0,45",
  potentialAcidity: "6,20",
  calcium: "2,10",
  magnesium: "1,00",
  potassium: "0,18",
  potassiumUnit: "cmolc/dm3",
  targetBaseSaturation: "70",
};

/** T = 0: no bases and no acidity, so V% and m% cannot be computed. */
const zeroCecInput = { ...mockInput, calcium: "0", magnesium: "0", potassium: "0", aluminum: "0", potentialAcidity: "0" };

/** Soil already above every target: no correction is needed. */
const richInput = {
  ...mockInput,
  phosphorus: "30",
  potassium: "0,5",
  calcium: "6",
  magnesium: "2",
  aluminum: "0",
  potentialAcidity: "2",
};

function resultOf(input: object = mockInput, config: object = defaultCorrectionConfig()): AnalysisResult {
  const response = interpretAnalysis(input, config);
  if (!response.ok) throw new Error(`Expected ok response, got ${JSON.stringify(response.fieldErrors)}`);
  return response.result;
}

function richConfig() {
  const config = defaultCorrectionConfig();
  return {
    ...config,
    phosphorus: { ...config.phosphorus, targetMgDm3: 12 },
    potassium: { ...config.potassium, targetCmolcDm3: 0.4 },
  };
}

describe("labels and search text", () => {
  it("should return the pt-BR label of an attribute", () => {
    expect(attributeLabel("phosphorus")).toBe("Fósforo (P)");
    expect(attributeLabel("potentialCec")).toBe("CTC potencial (T)");
  });

  it("should lowercase and strip diacritics and surrounding spaces", () => {
    expect(normalizeSearchText("  Fósforo CÁLCIO ")).toBe("fosforo calcio");
  });

  it("should describe the informed clay band", () => {
    expect(clayBandText("gt35lte60")).toBe("Faixa de argila informada: > 35% e ≤ 60%");
  });
});

describe("indicatorCards", () => {
  it("should format every indicator in order with unit and formula expression", () => {
    expect(indicatorCards(resultOf().indicators)).toEqual([
      { key: "baseSum", label: "Soma de bases (SB)", formula: "Ca²⁺ + Mg²⁺ + K⁺", value: "3,28", unit: "cmolc/dm³" },
      { key: "effectiveCec", label: "CTC efetiva (t)", formula: "SB + Al³⁺", value: "3,73", unit: "cmolc/dm³" },
      { key: "potentialCec", label: "CTC potencial (T)", formula: "SB + (H + Al)", value: "9,48", unit: "cmolc/dm³" },
      { key: "baseSaturation", label: "Saturação por bases (V%)", formula: "100 × SB / T", value: "34,6", unit: "%" },
      {
        key: "aluminumSaturation",
        label: "Saturação por alumínio (m%)",
        formula: "100 × Al³⁺ / t",
        value: "12,1",
        unit: "%",
      },
    ]);
  });

  it("should show V% and m% as not calculated, without unit, when T = 0", () => {
    const cards = indicatorCards(resultOf(zeroCecInput).indicators);
    const byKey = Object.fromEntries(cards.map((card) => [card.key, card]));
    expect(byKey.potentialCec).toMatchObject({ value: "0,00", unit: "cmolc/dm³" });
    expect(byKey.baseSaturation).toEqual({
      key: "baseSaturation",
      label: "Saturação por bases (V%)",
      formula: "100 × SB / T",
      value: "Não calculado",
    });
    expect(byKey.aluminumSaturation).toMatchObject({ value: "Não calculado" });
    expect(byKey.aluminumSaturation?.unit).toBeUndefined();
  });
});

describe("classificationRows", () => {
  const rows = () => classificationRows(resultOf().classifications);

  it("should keep the classification order and format value and unit per attribute", () => {
    const view = rows();
    expect(view.map((row) => row.attribute)).toEqual([
      "phCaCl2",
      "phosphorus",
      "potassium",
      "calcium",
      "magnesium",
      "carbon",
      "aluminum",
      "potentialAcidity",
      "baseSaturation",
      "aluminumSaturation",
      "clay",
      "sand",
      "silt",
    ]);
    const byAttribute = Object.fromEntries(view.map((row) => [row.attribute, row]));
    expect(byAttribute.phosphorus).toEqual({
      attribute: "phosphorus",
      label: "Fósforo (P)",
      value: "6,4",
      unit: "mg/dm³",
      classKey: "medium",
      status: "adequate",
    });
    expect(byAttribute.carbon).toMatchObject({ value: "21,0", unit: "g/dm³", classKey: "high" });
    expect(byAttribute.potentialAcidity).toMatchObject({ value: "6,20", unit: "cmolc/dm³", status: "attention" });
    expect(byAttribute.baseSaturation).toMatchObject({ value: "34,6", unit: "%", classKey: "low" });
  });

  it("should show an em dash as the unit of pH", () => {
    const ph = rows().find((row) => row.attribute === "phCaCl2");
    expect(ph).toMatchObject({ label: "pH em CaCl₂", value: "4,8", unit: "—", classKey: "highAcidity" });
  });

  it("should report sand and silt in percent without class", () => {
    const sand = rows().find((row) => row.attribute === "sand");
    const silt = rows().find((row) => row.attribute === "silt");
    expect(sand).toEqual({ attribute: "sand", label: "Areia", value: "28,0", unit: "%", classKey: null, status: null });
    expect(silt).toMatchObject({ label: "Silte", value: "30,0", unit: "%", classKey: null, status: null });
  });

  it("should flag that some attribute is not classifiable", () => {
    expect(hasNonClassifiable(resultOf().classifications)).toBe(true);
    const classifiedOnly = resultOf().classifications.filter((item) => item.classifiable);
    expect(hasNonClassifiable(classifiedOnly)).toBe(false);
  });
});

describe("customizedRulesText", () => {
  it("should say nothing when the default table was used", () => {
    expect(customizedRulesText([])).toBeNull();
  });

  it("should list the customized attributes by label", () => {
    expect(customizedRulesText(["phCaCl2", "potassium"])).toBe(
      "Interpretação feita com valores personalizados em: pH em CaCl₂, Potássio (K⁺).",
    );
  });
});

describe("filterClassificationRows", () => {
  const rows = () => classificationRows(resultOf().classifications);
  const labelsFor = (query: string) => filterClassificationRows(rows(), query).map((row) => row.label);

  it("should return every row for a blank query", () => {
    expect(filterClassificationRows(rows(), "   ")).toHaveLength(13);
  });

  it("should match labels ignoring accents and case", () => {
    expect(labelsFor("FOSFORO")).toEqual(["Fósforo (P)"]);
    expect(labelsFor("calcio")).toEqual(["Cálcio (Ca²⁺)"]);
  });

  it("should match partial labels across several rows", () => {
    expect(labelsFor("saturacao")).toEqual(["Saturação por bases (V%)", "Saturação por alumínio (m%)"]);
  });

  it("should return no rows when nothing matches", () => {
    expect(labelsFor("nitrogênio")).toEqual([]);
  });
});

describe("outOfTargetChips", () => {
  it("should describe V% below target and every attention class", () => {
    expect(outOfTargetChips(resultOf().outOfTarget)).toEqual([
      { key: "baseSaturation-belowTarget", title: "Saturação por bases", description: "34,6% — meta 70%" },
      { key: "phCaCl2-attentionClass", title: "pH em CaCl₂", description: "4,8 — classe Acidez alta" },
      {
        key: "aluminum-attentionClass",
        title: "Alumínio trocável (Al³⁺)",
        description: "0,45 cmolc/dm³ — classe Médio",
      },
      {
        key: "potentialAcidity-attentionClass",
        title: "Acidez potencial (H + Al)",
        description: "6,20 cmolc/dm³ — classe Alto",
      },
    ]);
  });
});

describe("correctionItems", () => {
  it("should describe lime, phosphorus and potassium with product, parameters and dose", () => {
    expect(correctionItems(resultOf())).toEqual([
      {
        key: "lime",
        title: "Calcário",
        product: "Calcário dolomítico",
        details: [
          { label: "PRNT", value: "85%" },
          { label: "CaO", value: "30%" },
          { label: "MgO", value: "18%" },
        ],
        dose: "3,95 t/ha",
      },
      {
        key: "phosphorus",
        title: "Fósforo",
        product: "Superfosfato simples",
        details: [
          { label: "P₂O₅", value: "18%" },
          { label: "Eficiência", value: "30%" },
          { label: "Meta de P", value: "10,0 mg/dm³ (meta padrão da faixa de argila)" },
        ],
        dose: "306 kg/ha",
      },
      {
        key: "potassium",
        title: "Potássio",
        product: "Cloreto de potássio",
        details: [
          { label: "K₂O", value: "60%" },
          { label: "Eficiência", value: "70%" },
          { label: "Meta de K", value: "0,30 cmolc/dm³ (meta padrão da faixa de argila)" },
        ],
        dose: "269 kg/ha",
      },
    ]);
  });

  it("should show no need and omit the default note when targets are informed and already met", () => {
    const [lime, phosphorus, potassium] = correctionItems(resultOf(richInput, richConfig()));
    expect(lime?.dose).toBe("Sem necessidade");
    expect(phosphorus?.dose).toBe("Sem necessidade");
    expect(potassium?.dose).toBe("Sem necessidade");
    expect(phosphorus?.details[2]).toEqual({ label: "Meta de P", value: "12,0 mg/dm³" });
    expect(potassium?.details[2]).toEqual({ label: "Meta de K", value: "0,40 cmolc/dm³" });
  });

  it("should show the lime dose as not calculated when V% is unknown", () => {
    const [lime, , potassium] = correctionItems(resultOf(zeroCecInput));
    expect(lime?.dose).toBe("Não calculado");
    expect(potassium?.dose).toBe("673 kg/ha");
  });
});

describe("comparisonRows", () => {
  const rows = () => comparisonRows(resultOf().comparison);

  it("should format before and after with units and keep the classes", () => {
    const byAttribute = Object.fromEntries(rows().map((row) => [row.attribute, row]));
    expect(byAttribute.baseSaturation).toEqual({
      attribute: "baseSaturation",
      label: "Saturação por bases (V%)",
      before: "34,6%",
      beforeClass: { classKey: "low", status: "attention" },
      after: "69,7%",
      afterClass: { classKey: "medium", status: "adequate" },
    });
    expect(byAttribute.calcium).toMatchObject({ before: "2,10 cmolc/dm³", after: "3,90 cmolc/dm³" });
    expect(byAttribute.phosphorus).toMatchObject({ before: "6,4 mg/dm³", after: "10,0 mg/dm³" });
    expect(byAttribute.baseSum).toEqual({
      attribute: "baseSum",
      label: "Soma de bases (SB)",
      before: "3,28 cmolc/dm³",
      beforeClass: null,
      after: "6,69 cmolc/dm³",
      afterClass: null,
    });
  });

  it("should show pH as without estimation rule", () => {
    const ph = rows().find((row) => row.attribute === "phCaCl2");
    expect(ph).toEqual({
      attribute: "phCaCl2",
      label: "pH em CaCl₂",
      before: "4,8",
      beforeClass: { classKey: "highAcidity", status: "attention" },
      after: "Sem regra de estimativa",
      afterClass: null,
    });
  });
});

describe("comparisonCharts", () => {
  it("should chart only the estimated nutrients and saturations, in chart order", () => {
    const charts = comparisonCharts(resultOf().comparison);
    expect(charts.map((chart) => chart.key)).toEqual([
      "baseSaturation",
      "aluminumSaturation",
      "calcium",
      "magnesium",
      "potassium",
      "phosphorus",
    ]);
  });

  it("should not append the unit to percent titles and append it to the others", () => {
    const titles = comparisonCharts(resultOf().comparison).map((chart) => chart.title);
    expect(titles).toContain("Saturação por bases (V%)");
    expect(titles).toContain("Cálcio (Ca²⁺) (cmolc/dm³)");
    expect(titles).toContain("Fósforo (P) (mg/dm³)");
  });

  it("should carry raw numbers in the data and a formatted accessible summary", () => {
    const phosphorus = comparisonCharts(resultOf().comparison).find((chart) => chart.key === "phosphorus");
    expect(phosphorus).toEqual({
      key: "phosphorus",
      title: "Fósforo (P) (mg/dm³)",
      unit: "mg/dm3",
      data: [{ indicator: "Fósforo (P)", before: 6.4, after: 10 }],
      summary: "Fósforo (P): antes da correção 6,4 mg/dm³; depois da correção (estimado) 10,0 mg/dm³.",
    });
  });

  it("should skip V% and m% when they could not be computed", () => {
    const keys = comparisonCharts(resultOf(zeroCecInput).comparison).map((chart) => chart.key);
    expect(keys).toEqual(["calcium", "magnesium", "potassium", "phosphorus"]);
  });

  it("should format bar labels in pt-BR by unit", () => {
    expect(chartValueFormatter("percent")(12.345)).toBe("12,3");
    expect(chartValueFormatter("cmolc/dm3")("0.3")).toBe("0,30");
  });
});
