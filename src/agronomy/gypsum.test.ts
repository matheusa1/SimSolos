import { describe, expect, it } from "vitest";
import { parameters } from "@/reference-data";
import { computeGypsum, type GypsumInput } from "./gypsum";
import { renderFormula } from "./trace";
import type { CalculationStep, FormulaStep, NoteStep } from "./types";

const params = parameters.gypsum;
const referenceProduct = { calciumPercent: 17, sulfurPercent: 13 };

const run = (overrides: Partial<Extract<GypsumInput, { method: "clay50" | "clay60" }>> = {}) =>
  computeGypsum({ method: "clay50", clayPercent: 42, product: referenceProduct, ...overrides }, params);

const cecSubsoil = { calcium: 0.2, magnesium: 0.2, potassium: 0.09, aluminum: 1.4 };
const runCec = (subsoil: Parameters<typeof computeGypsum>[0]["subsoil"] = cecSubsoil) =>
  computeGypsum({ method: "calciumCec", product: referenceProduct, subsoil: { ...cecSubsoil, ...subsoil } }, params);

const formula = (steps: CalculationStep[], key: string): FormulaStep => {
  const step = steps.find((s): s is FormulaStep => s.kind === "formula" && s.key === key);
  if (!step) throw new Error(`missing formula step ${key}`);
  return step;
};

const notes = (steps: CalculationStep[]): NoteStep[] => steps.filter((s): s is NoteStep => s.kind === "note");

describe("computeGypsum", () => {
  it("should compute the requirement as clay factor times clay percent", () => {
    const { value, steps } = run();
    expect(value.requirementKgHa).toBe(2100);
    const step = formula(steps, "gypsum.requirement");
    expect(step.inputs).toEqual([
      { symbol: "k", value: 50, unit: "none" },
      { symbol: "argila", value: 42, unit: "percent" },
    ]);
    expect(step.result).toEqual({ symbol: "NG", value: 2100, unit: "kg/ha" });
    expect(step.sourceIds).toEqual(["sousa-lobato-2004", "brasil-lima-cravo-2020"]);
  });

  it("should keep the dose equal to the requirement for a product with the reference calcium", () => {
    const { value, steps } = run();
    expect(value.doseKgHa).toBe(2100);
    const step = formula(steps, "gypsum.dose");
    expect(step.assumptionKey).toBe("gypsumPurityAdjustment");
    expect(step.inputs).toEqual([
      { symbol: "NG", value: 2100, unit: "kg/ha" },
      { symbol: "Ca_ref", value: 17, unit: "percent" },
      { symbol: "Ca_produto", value: 17, unit: "percent" },
    ]);
    expect(step.result).toEqual({ symbol: "dose", value: 2100, unit: "kg/ha" });
  });

  it("should adjust the dose to the product purity", () => {
    const { value } = run({ product: { calciumPercent: 20, sulfurPercent: 15 } });
    expect(value.doseKgHa).toBeCloseTo(1785, 10);
  });

  it("should compute calcium and sulfur supplied by the dose", () => {
    const { value, steps } = run();
    expect(value.calciumKgHa).toBeCloseTo(357, 10);
    expect(value.sulfurKgHa).toBeCloseTo(273, 10);
    expect(formula(steps, "gypsum.calcium").result).toEqual({ symbol: "Ca", value: value.calciumKgHa, unit: "kg/ha" });
    expect(formula(steps, "gypsum.sulfur").result).toEqual({ symbol: "S", value: value.sulfurKgHa, unit: "kg/ha" });
  });

  it("should not round non-integer results", () => {
    const { value } = run({ clayPercent: 33.3, product: { calciumPercent: 18.5, sulfurPercent: 15 } });
    expect(value.requirementKgHa).toBeCloseTo(1665, 10);
    expect(value.doseKgHa).toBe((50 * 33.3 * 17) / 18.5);
  });

  it("should render the formulas", () => {
    const { steps } = run();
    expect(renderFormula(formula(steps, "gypsum.requirement"))).toBe("NG = k × argila");
    expect(renderFormula(formula(steps, "gypsum.dose"))).toBe("dose = NG × Ca_ref / Ca_produto");
    expect(renderFormula(formula(steps, "gypsum.calcium"))).toBe("Ca = dose × Ca_produto / 100");
    expect(renderFormula(formula(steps, "gypsum.sulfur"))).toBe("S = dose × S_produto / 100");
  });

  it("should not evaluate criteria without subsoil data but still compute the dose", () => {
    const { value, steps } = run();
    expect(value.criteria).toEqual({ evaluated: false, indicated: null, triggers: [] });
    expect(value.doseKgHa).toBe(2100);
    expect(notes(steps).map((n) => n.key)).toEqual(["gypsum.criteriaNotEvaluated", "gypsum.notLimeSubstitute"]);
  });

  it("should not evaluate criteria with an empty subsoil object", () => {
    const { value } = run({ subsoil: {} });
    expect(value.criteria).toEqual({ evaluated: false, indicated: null, triggers: [] });
  });

  it.each([
    [{ calcium: 0.5 }, []],
    [{ calcium: 0.49 }, ["lowCalcium"]],
    [{ aluminum: 0.5 }, []],
    [{ aluminum: 0.51 }, ["highAluminum"]],
    [{ aluminumSaturation: 20 }, []],
    [{ aluminumSaturation: 20.1 }, ["highAluminumSaturation"]],
  ] as const)("should apply the threshold boundary for %o", (subsoil, triggers) => {
    const { value } = run({ subsoil });
    expect(value.criteria).toEqual({ evaluated: true, indicated: triggers.length > 0, triggers });
  });

  it("should collect every met trigger", () => {
    const { value } = run({ subsoil: { calcium: 0.2, aluminum: 0.8, aluminumSaturation: 45 } });
    expect(value.criteria.triggers).toEqual(["lowCalcium", "highAluminum", "highAluminumSaturation"]);
    expect(value.criteria.indicated).toBe(true);
  });

  it("should note only the provided criteria followed by the not-indicated verdict", () => {
    const { steps } = run({ subsoil: { calcium: 1.2, aluminumSaturation: 10 } });
    expect(notes(steps)).toEqual([
      {
        kind: "note",
        key: "gypsum.criterion",
        params: { criterion: "lowCalcium", value: 1.2, threshold: 0.5, met: "false" },
      },
      {
        kind: "note",
        key: "gypsum.criterion",
        params: { criterion: "highAluminumSaturation", value: 10, threshold: 20, met: "false" },
      },
      { kind: "note", key: "gypsum.notIndicated" },
      { kind: "note", key: "gypsum.notLimeSubstitute" },
    ]);
  });

  it("should note the indicated verdict when a criterion is met", () => {
    const { steps } = run({ subsoil: { aluminum: 0.9 } });
    expect(notes(steps).map((n) => n.key)).toEqual(["gypsum.criterion", "gypsum.indicated", "gypsum.notLimeSubstitute"]);
    expect(notes(steps)[0]?.params).toEqual({ criterion: "highAluminum", value: 0.9, threshold: 0.5, met: "true" });
  });

  it("should always end with the not-lime-substitute note", () => {
    for (const subsoil of [undefined, { calcium: 0.1 }, { calcium: 3 }]) {
      const { steps } = run({ subsoil });
      expect(steps.at(-1)).toEqual({ kind: "note", key: "gypsum.notLimeSubstitute" });
    }
  });

  it("should use the 60 factor for the clay60 method", () => {
    const { value, steps } = run({ method: "clay60", clayPercent: 17 });
    expect(value.requirementKgHa).toBe(1020);
    expect(formula(steps, "gypsum.requirement").inputs[0]).toEqual({ symbol: "k", value: 60, unit: "none" });
    expect(formula(steps, "gypsum.requirement").sourceIds).toEqual(["raij-1997"]);
  });

  describe("calciumCec method", () => {
    it("should reproduce the reference example (CTCe 1.89 gives about 6.0 t/ha)", () => {
      const { value, steps } = runCec();
      expect(formula(steps, "gypsum.cec").result.value).toBeCloseTo(1.89, 10);
      expect(value.requirementKgHa).toBeCloseTo(5977.6, 6);
      expect(value.doseKgHa).toBeCloseTo(5977.6, 6);
      expect(formula(steps, "gypsum.requirement").sourceIds).toEqual(["caires-guimaraes-2018"]);
    });

    it("should adjust the dose to the product purity", () => {
      const { value } = computeGypsum(
        { method: "calciumCec", product: { calciumPercent: 20, sulfurPercent: 16 }, subsoil: cecSubsoil },
        params,
      );
      expect(value.doseKgHa).toBeCloseTo((5977.6 * 17) / 20, 6);
    });

    it("should return zero and note it when calcium saturation already reaches the target", () => {
      const { value, steps } = runCec({ calcium: 1.5, magnesium: 0.1, potassium: 0.1, aluminum: 0 });
      expect(value.requirementKgHa).toBe(0);
      expect(value.doseKgHa).toBe(0);
      expect(notes(steps).map((n) => n.key)).toContain("gypsum.noNeed");
    });

    it("should still evaluate the indication criteria from the same subsoil data", () => {
      const { value } = runCec({ calcium: 0.3, aluminum: 0.6 });
      // m is deduced from the four cations (0.6 / 1.19 = 50%).
      expect(value.criteria.triggers).toEqual(["lowCalcium", "highAluminum", "highAluminumSaturation"]);
    });
  });
});
