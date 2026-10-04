import { describe, expect, it } from "vitest";
import { analysisInputSchema, correctionConfigSchema } from "./analysis";
import { parseInput } from "./parse";

const validForm = {
  clayBand: "gt15lte35",
  clayPercent: "30",
  sandPercent: "40",
  siltPercent: "30",
  phosphorus: "8,5",
  carbon: "20",
  phCaCl2: "5,1",
  aluminum: "0,2",
  potentialAcidity: "4,5",
  calcium: "3",
  magnesium: "1,2",
  calciumPlusMagnesium: "",
  potassium: "0,25",
  potassiumUnit: "cmolc/dm3",
  targetBaseSaturation: "70",
};

const errorsOf = (raw: unknown) => {
  const result = parseInput(analysisInputSchema, raw);
  return result.ok ? {} : result.fieldErrors;
};

const twoOfThree = "Informe ao menos dois entre cálcio, magnésio e cálcio + magnésio";

describe("analysisInputSchema", () => {
  it("should parse a complete form into numbers", () => {
    expect(parseInput(analysisInputSchema, validForm)).toEqual({
      ok: true,
      data: {
        clayBand: "gt15lte35",
        clayPercent: 30,
        sandPercent: 40,
        siltPercent: 30,
        phosphorus: 8.5,
        carbon: 20,
        phCaCl2: 5.1,
        aluminum: 0.2,
        potentialAcidity: 4.5,
        calcium: 3,
        magnesium: 1.2,
        calciumPlusMagnesium: undefined,
        potassium: 0.25,
        potassiumUnit: "cmolc/dm3",
        targetBaseSaturation: 70,
      },
    });
  });

  it("should accept a form without the optional texture fields", () => {
    const result = parseInput(analysisInputSchema, {
      ...validForm,
      clayPercent: "",
      sandPercent: undefined,
      siltPercent: null,
    });
    expect(result.ok).toBe(true);
  });

  it("should ask to select the clay band when missing", () => {
    expect(errorsOf({ ...validForm, clayBand: "" })).toEqual({ clayBand: ["Selecione a faixa de argila"] });
  });

  it("should reject an unknown clay band", () => {
    expect(errorsOf({ ...validForm, clayBand: "gt99" })).toEqual({ clayBand: ["Opção inválida"] });
  });

  it.each(["phosphorus", "carbon", "phCaCl2", "aluminum", "potentialAcidity", "potassium", "targetBaseSaturation"])(
    "should require %s",
    (field) => {
      expect(errorsOf({ ...validForm, [field]: "" })).toEqual({ [field]: ["Campo obrigatório"] });
    },
  );

  it("should require the potassium unit and reject unknown units", () => {
    expect(errorsOf({ ...validForm, potassiumUnit: "" })).toEqual({ potassiumUnit: ["Campo obrigatório"] });
    expect(errorsOf({ ...validForm, potassiumUnit: "ppm" })).toEqual({ potassiumUnit: ["Opção inválida"] });
  });

  it("should accept potassium in mg/dm3", () => {
    expect(parseInput(analysisInputSchema, { ...validForm, potassiumUnit: "mg/dm3", potassium: "78" }).ok).toBe(true);
  });

  it.each(["phosphorus", "carbon", "aluminum", "potentialAcidity", "calcium", "magnesium", "potassium"])(
    "should reject a negative %s",
    (field) => {
      expect(errorsOf({ ...validForm, [field]: "-0,1" })).toEqual({ [field]: ["Valor deve ser maior ou igual a 0"] });
    },
  );

  it("should reject text in a numeric field", () => {
    expect(errorsOf({ ...validForm, carbon: "vinte" })).toEqual({ carbon: ["Informe um número válido"] });
  });

  it("should reject pH 0 and pH above 14", () => {
    expect(errorsOf({ ...validForm, phCaCl2: "0" })).toEqual({ phCaCl2: ["Valor deve ser maior que 0"] });
    expect(errorsOf({ ...validForm, phCaCl2: "14,1" })).toEqual({ phCaCl2: ["Valor deve ser menor ou igual a 14"] });
  });

  it("should reject percentages above 100", () => {
    expect(errorsOf({ ...validForm, clayPercent: "", sandPercent: "101" })).toEqual({
      sandPercent: ["Valor deve ser menor ou igual a 100"],
    });
    expect(errorsOf({ ...validForm, targetBaseSaturation: "100,1" })).toEqual({
      targetBaseSaturation: ["Valor deve ser menor ou igual a 100"],
    });
  });

  it("should reject a target base saturation of 0", () => {
    expect(errorsOf({ ...validForm, targetBaseSaturation: "0" })).toEqual({
      targetBaseSaturation: ["Valor deve ser maior que 0"],
    });
  });

  describe("calcium and magnesium two-of-three rule", () => {
    const withCaMg = (calcium: string, magnesium: string, calciumPlusMagnesium: string) =>
      errorsOf({ ...validForm, calcium, magnesium, calciumPlusMagnesium });

    it.each([
      ["calcium and magnesium", "3", "1", ""],
      ["calcium and the sum", "3", "", "4"],
      ["magnesium and the sum", "", "1", "4"],
      ["all three", "3", "1", "4"],
    ])("should accept %s", (_label, calcium, magnesium, sum) => {
      expect(withCaMg(calcium, magnesium, sum)).toEqual({});
    });

    it("should flag every field when none is given", () => {
      expect(withCaMg("", "", "")).toEqual({
        calcium: [twoOfThree],
        magnesium: [twoOfThree],
        calciumPlusMagnesium: [twoOfThree],
      });
    });

    it.each([
      ["calcium", "3", "", "", ["magnesium", "calciumPlusMagnesium"]],
      ["magnesium", "", "1", "", ["calcium", "calciumPlusMagnesium"]],
      ["the sum", "", "", "4", ["calcium", "magnesium"]],
    ])("should flag the missing fields when only %s is given", (_label, calcium, magnesium, sum, missing) => {
      expect(withCaMg(calcium, magnesium, sum)).toEqual(
        Object.fromEntries((missing as string[]).map((field) => [field, [twoOfThree]])),
      );
    });

    it("should not check consistency between calcium, magnesium and the sum", () => {
      expect(withCaMg("3", "1", "10")).toEqual({});
    });

    it("should count an invalid value as given and only report it as invalid", () => {
      expect(withCaMg("abc", "1", "")).toEqual({ calcium: ["Informe um número válido"] });
    });

    it("should still apply the rule when an unrelated field is invalid", () => {
      expect(errorsOf({ ...validForm, phosphorus: "", magnesium: "", calciumPlusMagnesium: "4" })).toEqual({
        phosphorus: ["Campo obrigatório"],
      });
      expect(errorsOf({ ...validForm, phosphorus: "", calcium: "", magnesium: "" })).toEqual({
        phosphorus: ["Campo obrigatório"],
        calcium: [twoOfThree],
        magnesium: [twoOfThree],
        calciumPlusMagnesium: [twoOfThree],
      });
    });
  });

  describe("clay percent against the selected band", () => {
    const texture = { sandPercent: "", siltPercent: "" };

    it("should accept the upper boundary of the band", () => {
      expect(errorsOf({ ...validForm, ...texture, clayPercent: "35" })).toEqual({});
    });

    it("should reject a value just above the band", () => {
      expect(errorsOf({ ...validForm, ...texture, clayPercent: "35,1" })).toEqual({
        clayPercent: ["Teor de argila fora da faixa selecionada"],
      });
    });

    it("should reject the lower boundary, which belongs to the previous band", () => {
      expect(errorsOf({ ...validForm, ...texture, clayPercent: "15" })).toEqual({
        clayPercent: ["Teor de argila fora da faixa selecionada"],
      });
    });
  });

  describe("texture sum", () => {
    it("should accept a sum up to 100.5", () => {
      expect(errorsOf({ ...validForm, clayPercent: "30", sandPercent: "40,5", siltPercent: "30" })).toEqual({});
    });

    it("should flag the sand field when the sum exceeds 100.5", () => {
      expect(errorsOf({ ...validForm, clayPercent: "30", sandPercent: "41", siltPercent: "30" })).toEqual({
        sandPercent: ["Argila + areia + silte não pode passar de 100%"],
      });
    });

    it("should skip the sum when a texture field is missing", () => {
      expect(errorsOf({ ...validForm, clayPercent: "30", sandPercent: "90", siltPercent: "" })).toEqual({});
    });
  });
});

describe("correctionConfigSchema", () => {
  const config = {
    lime: { productId: "dolomiticLime", prnt: "85", caoPercent: "30", mgoPercent: "18" },
    phosphorus: { productId: "tripleSuperphosphate", p2o5Percent: "46", efficiencyPercent: "30", targetMgDm3: "" },
    potassium: { productId: "potassiumChloride", k2oPercent: "60", efficiencyPercent: "70", targetCmolcDm3: "0,3" },
  };

  it("should parse products and leave missing targets undefined", () => {
    expect(parseInput(correctionConfigSchema, config)).toEqual({
      ok: true,
      data: {
        lime: { productId: "dolomiticLime", prnt: 85, caoPercent: 30, mgoPercent: 18 },
        phosphorus: {
          productId: "tripleSuperphosphate",
          p2o5Percent: 46,
          efficiencyPercent: 30,
          targetMgDm3: undefined,
        },
        potassium: { productId: "potassiumChloride", k2oPercent: 60, efficiencyPercent: 70, targetCmolcDm3: 0.3 },
      },
    });
  });

  it("should reject non-positive targets", () => {
    const result = parseInput(correctionConfigSchema, {
      ...config,
      phosphorus: { ...config.phosphorus, targetMgDm3: "0" },
      potassium: { ...config.potassium, targetCmolcDm3: "-1" },
    });
    expect(result).toEqual({
      ok: false,
      fieldErrors: {
        "phosphorus.targetMgDm3": ["Valor deve ser maior que 0"],
        "potassium.targetCmolcDm3": ["Valor deve ser maior que 0"],
      },
    });
  });

  it("should report edited product values by nested path", () => {
    const result = parseInput(correctionConfigSchema, {
      ...config,
      lime: { ...config.lime, prnt: "0", productId: "unknown" },
    });
    expect(result).toEqual({
      ok: false,
      fieldErrors: { "lime.productId": ["Produto desconhecido"], "lime.prnt": ["Valor deve ser maior que 0"] },
    });
  });
});
