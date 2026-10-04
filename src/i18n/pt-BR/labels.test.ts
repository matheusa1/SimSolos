import { describe, it, expect } from "vitest";
import { ptBR } from "./index";
import { interpretationRules } from "@/reference-data/interpretation-rules";
import { products } from "@/reference-data/products";

describe("i18n pt-BR labels coverage", () => {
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
