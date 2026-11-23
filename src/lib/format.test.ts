import { describe, it, expect } from "vitest";
import { formatCost, formatNumber, formatQuantity, formatInterval, formatValueForTrace, fillTemplate, stepLabel, noteText } from "./format";
import { ptBR } from "@/i18n/pt-BR";
import { interpretationRules } from "@/reference-data/interpretation-rules";
import { products } from "@/reference-data/products";

describe("formatNumber", () => {
  it("formats cmolc/dm3 with 2 decimals and comma", () => {
    expect(formatNumber(3.28, "cmolc/dm3")).toBe("3,28");
  });

  it("formats percent with 1 decimal", () => {
    expect(formatNumber(34.5991, "percent")).toBe("34,6");
  });

  it("formats kg/ha with thousands separator and no decimals", () => {
    expect(formatNumber(2100, "kg/ha")).toBe("2.100");
  });

  it("formats none with up to 4 significant decimals", () => {
    expect(formatNumber(390.98, "none")).toBe("390,98");
  });

  it("formats pH with 1 decimal", () => {
    expect(formatNumber(5.85, "pH")).toBe("5,9");
  });

  it("formats mg/dm3 with 1 decimal", () => {
    expect(formatNumber(12.45, "mg/dm3")).toBe("12,5");
  });

  it("formats g/dm3 with 1 decimal", () => {
    expect(formatNumber(8.34, "g/dm3")).toBe("8,3");
  });

  it("formats t/ha with 2 decimals", () => {
    expect(formatNumber(5.678, "t/ha")).toBe("5,68");
  });

  it("formats cm with no decimals", () => {
    expect(formatNumber(45.6, "cm")).toBe("46");
  });

  it("renders negative zero as 0", () => {
    expect(formatNumber(-0.000001, "kg/ha")).toBe("0");
    expect(formatNumber(-0.001, "cmolc/dm3")).toBe("0,00");
    expect(formatNumber(-0, "percent")).toBe("0,0");
  });

  it("formats none with 4 decimal places maximum", () => {
    expect(formatNumber(1.123456789, "none")).toBe("1,1235");
  });
});

describe("formatQuantity", () => {
  it("formats cmolc/dm3 with unit label", () => {
    expect(formatQuantity(3.28, "cmolc/dm3")).toBe("3,28 cmolc/dm³");
  });

  it("formats percent with % and space", () => {
    expect(formatQuantity(34.6, "percent")).toBe("34,6%");
  });

  it("formats pH without unit label", () => {
    expect(formatQuantity(5.9, "pH")).toBe("5,9");
  });

  it("formats none without unit label", () => {
    expect(formatQuantity(390.98, "none")).toBe("390,98");
  });

  it("formats t/ha with unit label", () => {
    expect(formatQuantity(5.68, "t/ha")).toBe("5,68 t/ha");
  });

  it("formats kg/ha with unit label", () => {
    expect(formatQuantity(2100, "kg/ha")).toBe("2.100 kg/ha");
  });
});

describe("formatInterval", () => {
  it("formats interval with only max as ≤", () => {
    expect(formatInterval({ min: null, max: 4.3 }, "pH")).toBe("≤ 4,3");
  });

  it("formats interval with only min as >", () => {
    expect(formatInterval({ min: 6.0, max: null }, "pH")).toBe("> 6,0");
  });

  it("formats interval with both bounds", () => {
    expect(formatInterval({ min: 4.3, max: 5.0 }, "pH")).toBe("> 4,3 e ≤ 5,0");
  });

  it("formats interval with mg/dm3", () => {
    expect(formatInterval({ min: 10, max: 20 }, "mg/dm3")).toBe("> 10,0 e ≤ 20,0");
  });

  it("formats interval for percent", () => {
    expect(formatInterval({ min: 25, max: 50 }, "percent")).toBe("> 25,0 e ≤ 50,0");
  });
});

describe("formatValueForTrace", () => {
  it("is the same as formatNumber", () => {
    expect(formatValueForTrace(3.28, "cmolc/dm3")).toBe("3,28");
    expect(formatValueForTrace(34.6, "percent")).toBe("34,6");
  });
});

describe("fillTemplate", () => {
  it("replaces single placeholder", () => {
    expect(fillTemplate("V% não calculável: {reason}.", { reason: "zero" })).toBe("V% não calculável: zero.");
  });

  it("replaces multiple placeholders", () => {
    expect(fillTemplate("Diferença {diff} ≤ {tol}.", { diff: "0,5", tol: "1,0" })).toBe(
      "Diferença 0,5 ≤ 1,0."
    );
  });

  it("ignores missing placeholders", () => {
    expect(fillTemplate("Diferença {diff}.", {})).toBe("Diferença {diff}.");
  });
});

describe("stepLabel", () => {
  it("returns Portuguese label for known step key", () => {
    expect(stepLabel("indicators.baseSum")).toBe("Soma de bases");
  });

  it("returns key if label not found", () => {
    expect(stepLabel("unknown.key")).toBe("unknown.key");
  });
});

describe("noteText", () => {
  it("returns note text without params", () => {
    const text = noteText("indicators.baseSaturationNotComputable", {});
    expect(text).toContain("V% não calculável");
  });

  it("fills template with params and formats numbers", () => {
    const text = noteText("conversions.calciumMagnesiumConsistent", {
      difference: 0.5,
      tolerance: 1.0,
    });
    expect(text).toContain("0,5");
    expect(text).toContain("1");
  });

  it("returns note key if label not found", () => {
    expect(noteText("unknown.note", {})).toBe("unknown.note");
  });

  it("translates attribute and class keys instead of showing them raw", () => {
    expect(noteText("outOfTarget.attentionClass", { attribute: "aluminum", classKey: "medium", value: 0.45 })).toBe(
      "Alumínio trocável (Al³⁺) classificado como Médio.",
    );
  });

  it("translates gypsum criterion and met flag", () => {
    expect(
      noteText("gypsum.criterion", { criterion: "lowCalcium", value: 0.3, threshold: 0.5, met: "true" }),
    ).toBe("Critério Ca²⁺ abaixo do limite (cmolc/dm³): valor 0,3, limite 0,5, atendido: sim.");
    expect(
      noteText("gypsum.criterion", { criterion: "highAluminumSaturation", value: 12, threshold: 20, met: "false" }),
    ).toBe("Critério m% acima do limite (%): valor 12, limite 20, atendido: não.");
  });

  it("translates the clay band of a default target", () => {
    expect(
      noteText("targets.phosphorusDefault", { clayBand: "gt35lte60", target: 10 }),
    ).toBe("Meta de P não informada: aplicada a meta de referência da faixa 35 a 60% de argila (10 mg/dm³).");
  });
});

describe("label coverage", () => {
  it("every classKey in interpretationRules has a label in common.classes", () => {
    const classKeys = new Set<string>();
    for (const rule of interpretationRules) {
      for (const cls of rule.classes) {
        classKeys.add(cls.classKey);
      }
    }
    for (const key of classKeys) {
      expect(ptBR.common.classes).toHaveProperty(key);
    }
  });

  it("every product id has a label in common.products", () => {
    for (const kind of Object.keys(products)) {
      for (const product of products[kind as keyof typeof products]) {
        expect(ptBR.common.products).toHaveProperty(product.id);
      }
    }
  });

  it("every AttributeKey has a label in common.attributes", () => {
    const attributeKeys = [
      "phCaCl2",
      "phosphorus",
      "potassium",
      "calcium",
      "magnesium",
      "calciumPlusMagnesium",
      "carbon",
      "aluminum",
      "potentialAcidity",
      "baseSaturation",
      "aluminumSaturation",
      "clay",
      "sand",
      "silt",
      "baseSum",
      "effectiveCec",
      "potentialCec",
    ];
    for (const key of attributeKeys) {
      expect(ptBR.common.attributes).toHaveProperty(key);
    }
  });

  it("every Unit has an entry in common.units", () => {
    const units = ["cmolc/dm3", "mg/dm3", "g/dm3", "percent", "t/ha", "kg/ha", "cm", "pH", "none"];
    for (const unit of units) {
      expect(ptBR.common.units).toHaveProperty(unit);
    }
  });
});

describe("formatCost", () => {
  it("formats with 2 decimals, comma and thousands separator", () => {
    expect(formatCost(1234.5)).toBe("1.234,50");
    expect(formatCost(0)).toBe("0,00");
  });
});
