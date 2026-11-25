import { describe, expect, it } from "vitest";
import { parameters } from "@/reference-data";
import { computeGypsum, type CecSubsoilData, type GypsumInput } from "./gypsum";
import type { CalculationStep, FormulaStep, NoteStep } from "./types";

const product = { calciumPercent: 17, sulfurPercent: 13 };
const cecSubsoil = { calcium: 0.2, magnesium: 0.2, potassium: 0.09, aluminum: 1.4 };

const compute = (input: Omit<GypsumInput, "product">) =>
  computeGypsum({ ...input, product } as GypsumInput, parameters.gypsum);
const runCec = (subsoil: Partial<CecSubsoilData> = {}) =>
  compute({ method: "calciumCec", subsoil: { ...cecSubsoil, ...subsoil } } as GypsumInput);

const formula = (steps: CalculationStep[], key: string) =>
  steps.find((step): step is FormulaStep => step.kind === "formula" && step.key === key);
const noteKeys = (steps: CalculationStep[]) =>
  steps.filter((step): step is NoteStep => step.kind === "note").map((step) => step.key);

describe("gypsum calcium saturation indication", () => {
  it("CA04: should report calcium saturation below 54% without changing the dose", () => {
    const { value, steps } = runCec();
    expect(value.calciumSaturation?.percent).toBeCloseTo((0.2 / 1.89) * 100, 10);
    expect(value.calciumSaturation).toMatchObject({ thresholdPercent: 54, below: true });
    expect(value.doseKgHa).toBeCloseTo(5977.6, 6);
    expect(formula(steps, "gypsum.calciumSaturation")?.sourceIds).toEqual(["caires-guimaraes-2018"]);
    expect(noteKeys(steps)).toContain("gypsum.calciumSaturationBelow");
  });

  it("CA04: should treat exactly 54% as not below and still compute the dose", () => {
    const { value, steps } = runCec({ calcium: 2.7, magnesium: 1, potassium: 0.3, aluminum: 1 });
    expect(value.calciumSaturation?.below).toBe(false);
    expect(value.doseKgHa).toBeGreaterThan(0);
    expect(noteKeys(steps)).toContain("gypsum.calciumSaturationAtOrAbove");
  });

  it("CA04: should omit the indication when the effective CEC is zero", () => {
    const { value, steps } = runCec({ calcium: 0, magnesium: 0, potassium: 0, aluminum: 0 });
    expect(value.calciumSaturation).toBeNull();
    expect(formula(steps, "gypsum.calciumSaturation")).toBeUndefined();
    expect(formula(steps, "gypsum.aluminumSaturation")).toBeUndefined();
  });

  it("CA04: should not report it for the clay methods", () => {
    const { value } = compute({ method: "clay50", clayPercent: 40, subsoil: cecSubsoil } as GypsumInput);
    expect(value.calciumSaturation).toBeNull();
  });
});

describe("gypsum derived aluminum saturation", () => {
  it("CA05: should derive m from the four cations and use it in the criteria", () => {
    const { value, steps } = runCec();
    expect(formula(steps, "gypsum.aluminumSaturation")?.result.value).toBeCloseTo((1.4 / 1.89) * 100, 10);
    expect(value.criteria.triggers).toContain("highAluminumSaturation");
  });

  it("CA05: should derive m for the clay methods too", () => {
    const { steps } = compute({ method: "clay50", clayPercent: 40, subsoil: cecSubsoil } as GypsumInput);
    expect(formula(steps, "gypsum.aluminumSaturation")).toBeDefined();
  });

  it("CA05: should keep an informed m", () => {
    const { value, steps } = runCec({ aluminumSaturation: 10 });
    expect(formula(steps, "gypsum.aluminumSaturation")).toBeUndefined();
    expect(value.criteria.triggers).not.toContain("highAluminumSaturation");
  });

  it("CA05: should not derive m without the four cations", () => {
    const subsoil = { calcium: 0.3, aluminum: 0.6 };
    const { steps } = compute({ method: "clay50", clayPercent: 42, subsoil } as GypsumInput);
    expect(formula(steps, "gypsum.aluminumSaturation")).toBeUndefined();
  });
});

describe("gypsum method limits note", () => {
  it("CA06: should record that no-till history and crop are not checked", () => {
    expect(noteKeys(runCec().steps)).toContain("gypsum.methodLimits");
  });

  it("CA06: should not add the note to the clay methods", () => {
    const { steps } = compute({ method: "clay50", clayPercent: 40 } as GypsumInput);
    expect(noteKeys(steps)).not.toContain("gypsum.methodLimits");
  });
});
