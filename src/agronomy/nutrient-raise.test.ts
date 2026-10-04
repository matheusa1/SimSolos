import { describe, expect, it } from "vitest";

import { K_TO_K2O, P_KG_HA_PER_MG_DM3_PER_CM, P_TO_P2O5, POTASSIUM_MOLAR_MASS } from "./constants";
import {
  computePhosphorusRaise,
  computePotassiumRaise,
  type NutrientRaiseInput,
} from "./nutrient-raise";
import { renderFormula } from "./trace";
import type { CalculationStep, FormulaStep } from "./types";

const SOURCES = ["pauletti-motta-2019", "sobral-2015"];

const TSP = { concentrationPercent: 46, efficiencyPercent: 30 };
const SSP = { concentrationPercent: 18, efficiencyPercent: 30 };

const phosphorusInput: NutrientRaiseInput = { current: 6.4, target: 10, depthCm: 20, source: TSP };

function formulaStepByKey(steps: CalculationStep[], key: string): FormulaStep {
  const step = steps.find(
    (candidate): candidate is FormulaStep => candidate.kind === "formula" && candidate.key === key,
  );
  if (!step) throw new Error(`formula step ${key} not found`);
  return step;
}

describe("computePhosphorusRaise", () => {
  it("should compute element, oxide and product dose for triple superphosphate", () => {
    const { value } = computePhosphorusRaise(phosphorusInput);
    const element = (10 - 6.4) * P_KG_HA_PER_MG_DM3_PER_CM * 20;
    const oxide = element * P_TO_P2O5;

    expect(value.needed).toBe(true);
    expect(value.elementKgHa).toBe(element);
    expect(value.elementKgHa).toBeCloseTo(7.2, 10);
    expect(value.oxideKgHa).toBe(oxide);
    expect(value.oxideKgHa).toBeCloseTo(16.49808, 10);
    expect(value.doseKgHa).toBe(oxide / (46 / 100) / (30 / 100));
  });

  it("should require a larger dose of single superphosphate in the ratio of concentrations", () => {
    const triple = computePhosphorusRaise(phosphorusInput).value;
    const single = computePhosphorusRaise({ ...phosphorusInput, source: SSP }).value;

    expect(single.oxideKgHa).toBe(triple.oxideKgHa);
    expect(single.doseKgHa / triple.doseKgHa).toBeCloseTo(46 / 18, 10);
  });

  it("should double the amounts when the layer depth doubles", () => {
    const shallow = computePhosphorusRaise(phosphorusInput).value;
    const deep = computePhosphorusRaise({ ...phosphorusInput, depthCm: 40 }).value;

    expect(deep.elementKgHa).toBeCloseTo(shallow.elementKgHa * 2, 10);
    expect(deep.oxideKgHa).toBeCloseTo(shallow.oxideKgHa * 2, 10);
    expect(deep.doseKgHa).toBeCloseTo(shallow.doseKgHa * 2, 10);
  });

  it("should estimate the soil level after the dose back at the target", () => {
    const { value } = computePhosphorusRaise(phosphorusInput);

    expect(value.estimatedAfter).toBeCloseTo(10, 10);
  });

  it.each([
    ["equal to", 10],
    ["above", 12.5],
  ])("should report no need when the current level is %s the target", (_label, current) => {
    const { value, steps } = computePhosphorusRaise({ ...phosphorusInput, current });

    expect(value).toEqual({
      needed: false,
      elementKgHa: 0,
      oxideKgHa: 0,
      doseKgHa: 0,
      estimatedAfter: current,
    });
    expect(steps.map((step) => step.key)).toEqual(["phosphorus.deficit", "phosphorus.noNeed"]);
    expect(steps[1]).toEqual({
      kind: "note",
      key: "phosphorus.noNeed",
      params: { current, target: 10 },
    });
  });

  it("should trace every step with sources and rendered formulas", () => {
    const { steps } = computePhosphorusRaise(phosphorusInput);

    expect(steps.map((step) => step.key)).toEqual([
      "phosphorus.deficit",
      "phosphorus.element",
      "phosphorus.oxide",
      "phosphorus.dose",
      "phosphorus.estimatedAfter",
    ]);
    for (const step of steps) {
      expect(step.kind === "formula" && step.sourceIds).toEqual(SOURCES);
    }
    expect(renderFormula(formulaStepByKey(steps, "phosphorus.deficit"))).toBe("ΔP = P_meta − P");
    expect(renderFormula(formulaStepByKey(steps, "phosphorus.element"))).toBe("P = ΔP × c_P × p");
    expect(renderFormula(formulaStepByKey(steps, "phosphorus.oxide"))).toBe("P₂O₅ = P × f_P₂O₅");
    expect(renderFormula(formulaStepByKey(steps, "phosphorus.dose"))).toBe(
      "dose = P₂O₅ / (conc / 100) / (efic / 100)",
    );
    expect(renderFormula(formulaStepByKey(steps, "phosphorus.estimatedAfter"))).toBe(
      "P' = P + dose × (conc / 100) × (efic / 100) / f_P₂O₅ / (c_P × p)",
    );
  });

  it("should expose constants and source parameters with their units", () => {
    const { steps } = computePhosphorusRaise(phosphorusInput);
    const deficit = formulaStepByKey(steps, "phosphorus.deficit");
    const element = formulaStepByKey(steps, "phosphorus.element");
    const oxide = formulaStepByKey(steps, "phosphorus.oxide");
    const dose = formulaStepByKey(steps, "phosphorus.dose");
    const after = formulaStepByKey(steps, "phosphorus.estimatedAfter");

    expect(deficit.result).toEqual({ symbol: "ΔP", value: 10 - 6.4, unit: "mg/dm3" });
    expect(element.inputs).toContainEqual({
      symbol: "c_P",
      value: P_KG_HA_PER_MG_DM3_PER_CM,
      unit: "none",
    });
    expect(element.inputs).toContainEqual({ symbol: "p", value: 20, unit: "cm" });
    expect(element.result.unit).toBe("kg/ha");
    expect(oxide.inputs).toContainEqual({ symbol: "f_P₂O₅", value: P_TO_P2O5, unit: "none" });
    expect(dose.inputs).toContainEqual({ symbol: "conc", value: 46, unit: "percent" });
    expect(dose.inputs).toContainEqual({ symbol: "efic", value: 30, unit: "percent" });
    expect(dose.result.symbol).toBe("dose");
    expect(dose.result.unit).toBe("kg/ha");
    expect(after.result.symbol).toBe("P'");
    expect(after.result.unit).toBe("mg/dm3");
  });
});

const KCL = { concentrationPercent: 60, efficiencyPercent: 70 };
const potassiumInput: NutrientRaiseInput = { current: 0.18, target: 0.3, depthCm: 20, source: KCL };

describe("computePotassiumRaise", () => {
  it("should compute element, oxide and product dose for potassium chloride", () => {
    const { value } = computePotassiumRaise(potassiumInput);
    const element = (0.3 - 0.18) * POTASSIUM_MOLAR_MASS * 20;
    const oxide = element * K_TO_K2O;

    expect(value.needed).toBe(true);
    expect(value.elementKgHa).toBe(element);
    expect(value.elementKgHa).toBeCloseTo(0.12 * 39.098 * 20, 10);
    expect(value.oxideKgHa).toBe(oxide);
    expect(value.doseKgHa).toBe(oxide / (60 / 100) / (70 / 100));
  });

  it("should estimate the soil level after the dose back at the target", () => {
    const { value } = computePotassiumRaise(potassiumInput);

    expect(value.estimatedAfter).toBeCloseTo(0.3, 10);
  });

  it("should double the amounts when the layer depth doubles", () => {
    const shallow = computePotassiumRaise(potassiumInput).value;
    const deep = computePotassiumRaise({ ...potassiumInput, depthCm: 40 }).value;

    expect(deep.elementKgHa).toBeCloseTo(shallow.elementKgHa * 2, 10);
    expect(deep.doseKgHa).toBeCloseTo(shallow.doseKgHa * 2, 10);
  });

  it.each([
    ["equal to", 0.3],
    ["above", 0.45],
  ])("should report no need when the current level is %s the target", (_label, current) => {
    const { value, steps } = computePotassiumRaise({ ...potassiumInput, current });

    expect(value).toEqual({
      needed: false,
      elementKgHa: 0,
      oxideKgHa: 0,
      doseKgHa: 0,
      estimatedAfter: current,
    });
    expect(steps.map((step) => step.key)).toEqual(["potassium.deficit", "potassium.noNeed"]);
    expect(steps[1]).toEqual({
      kind: "note",
      key: "potassium.noNeed",
      params: { current, target: 0.3 },
    });
  });

  it("should trace every step with sources and rendered formulas", () => {
    const { steps } = computePotassiumRaise(potassiumInput);

    expect(steps.map((step) => step.key)).toEqual([
      "potassium.deficit",
      "potassium.element",
      "potassium.oxide",
      "potassium.dose",
      "potassium.estimatedAfter",
    ]);
    for (const step of steps) {
      expect(step.kind === "formula" && step.sourceIds).toEqual(SOURCES);
    }
    expect(renderFormula(formulaStepByKey(steps, "potassium.deficit"))).toBe("ΔK = K_meta − K");
    expect(renderFormula(formulaStepByKey(steps, "potassium.element"))).toBe("K = ΔK × c_K × p");
    expect(renderFormula(formulaStepByKey(steps, "potassium.oxide"))).toBe("K₂O = K × f_K₂O");
    expect(renderFormula(formulaStepByKey(steps, "potassium.dose"))).toBe(
      "dose = K₂O / (conc / 100) / (efic / 100)",
    );
    expect(renderFormula(formulaStepByKey(steps, "potassium.estimatedAfter"))).toBe(
      "K' = K + dose × (conc / 100) × (efic / 100) / f_K₂O / (c_K × p)",
    );
  });

  it("should expose constants with unit none and soil levels in cmolc/dm3", () => {
    const { steps } = computePotassiumRaise(potassiumInput);
    const deficit = formulaStepByKey(steps, "potassium.deficit");
    const element = formulaStepByKey(steps, "potassium.element");
    const oxide = formulaStepByKey(steps, "potassium.oxide");
    const after = formulaStepByKey(steps, "potassium.estimatedAfter");

    expect(deficit.result).toEqual({ symbol: "ΔK", value: 0.3 - 0.18, unit: "cmolc/dm3" });
    expect(element.inputs).toContainEqual({
      symbol: "c_K",
      value: POTASSIUM_MOLAR_MASS,
      unit: "none",
    });
    expect(oxide.inputs).toContainEqual({ symbol: "f_K₂O", value: K_TO_K2O, unit: "none" });
    expect(after.result.unit).toBe("cmolc/dm3");
  });
});
