import { describe, expect, it } from "vitest";
import { parseInput } from "./parse";
import {
  gypsumSimulationSchema,
  limingSimulationSchema,
  phosphorusSimulationSchema,
  potassiumSimulationSchema,
} from "./simulations";

const phosphorusProduct = (productId: string) => ({ productId, p2o5Percent: "46", efficiencyPercent: "30" });
const phosphorusIds = [
  "singleSuperphosphate",
  "tripleSuperphosphate",
  "monoammoniumPhosphate",
  "reactiveRockPhosphate",
];
const phosphorusInput = {
  current: "4,2",
  target: "12",
  depthCm: "20",
  products: [phosphorusProduct("tripleSuperphosphate")],
};

describe("phosphorusSimulationSchema", () => {
  it("should parse a valid simulation into numbers", () => {
    expect(parseInput(phosphorusSimulationSchema, phosphorusInput)).toEqual({
      ok: true,
      data: {
        current: 4.2,
        target: 12,
        depthCm: 20,
        products: [{ productId: "tripleSuperphosphate", p2o5Percent: 46, efficiencyPercent: 30 }],
      },
    });
  });

  it("should reject a negative current value, a zero target and a depth above 100", () => {
    const input = { ...phosphorusInput, current: "-1", target: "0", depthCm: "101" };
    expect(parseInput(phosphorusSimulationSchema, input)).toEqual({
      ok: false,
      fieldErrors: {
        current: ["Valor deve ser maior ou igual a 0"],
        target: ["Valor deve ser maior que 0"],
        depthCm: ["Valor deve ser menor ou igual a 100"],
      },
    });
  });

  it("should reject a zero depth", () => {
    expect(parseInput(phosphorusSimulationSchema, { ...phosphorusInput, depthCm: "0" })).toEqual({
      ok: false,
      fieldErrors: { depthCm: ["Valor deve ser maior que 0"] },
    });
  });

  it("should reject an empty product list", () => {
    expect(parseInput(phosphorusSimulationSchema, { ...phosphorusInput, products: [] })).toEqual({
      ok: false,
      fieldErrors: { products: ["Selecione ao menos 1 produto"] },
    });
  });

  it("should reject a missing product list", () => {
    expect(parseInput(phosphorusSimulationSchema, { ...phosphorusInput, products: undefined })).toEqual({
      ok: false,
      fieldErrors: { products: ["Selecione ao menos 1 produto"] },
    });
  });

  it("should reject more than six products", () => {
    const products = Array.from({ length: 7 }, (_, index) => ({
      ...phosphorusProduct(phosphorusIds[index % phosphorusIds.length] ?? ""),
      p2o5Percent: String(10 + index),
    }));
    const result = parseInput(phosphorusSimulationSchema, { ...phosphorusInput, products });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.fieldErrors.products).toEqual(["Selecione no máximo 6 produtos"]);
  });

  it("should flag repeated products at their position", () => {
    const products = [
      phosphorusProduct("tripleSuperphosphate"),
      phosphorusProduct("singleSuperphosphate"),
      phosphorusProduct("tripleSuperphosphate"),
    ];
    expect(parseInput(phosphorusSimulationSchema, { ...phosphorusInput, products })).toEqual({
      ok: false,
      fieldErrors: { "products.2.productId": ["Produto repetido na lista"] },
    });
  });

  it("should report edited product values by indexed path", () => {
    const products = [
      phosphorusProduct("tripleSuperphosphate"),
      { ...phosphorusProduct("singleSuperphosphate"), efficiencyPercent: "0" },
    ];
    expect(parseInput(phosphorusSimulationSchema, { ...phosphorusInput, products })).toEqual({
      ok: false,
      fieldErrors: { "products.1.efficiencyPercent": ["Valor deve ser maior que 0"] },
    });
  });

  it("should reject an unknown product in the list", () => {
    const products = [phosphorusProduct("potassiumChloride")];
    expect(parseInput(phosphorusSimulationSchema, { ...phosphorusInput, products })).toEqual({
      ok: false,
      fieldErrors: { "products.0.productId": ["Produto desconhecido"] },
    });
  });
});

describe("potassiumSimulationSchema", () => {
  const input = {
    current: "78",
    potassiumUnit: "mg/dm3",
    target: "0,3",
    depthCm: "20",
    products: [{ productId: "potassiumChloride", k2oPercent: "60", efficiencyPercent: "70" }],
  };

  it("should parse a valid simulation", () => {
    expect(parseInput(potassiumSimulationSchema, input)).toEqual({
      ok: true,
      data: {
        current: 78,
        potassiumUnit: "mg/dm3",
        target: 0.3,
        depthCm: 20,
        products: [{ productId: "potassiumChloride", k2oPercent: 60, efficiencyPercent: 70 }],
      },
    });
  });

  it("should require the unit and a positive target", () => {
    expect(parseInput(potassiumSimulationSchema, { ...input, potassiumUnit: "", target: "0" })).toEqual({
      ok: false,
      fieldErrors: { potassiumUnit: ["Campo obrigatório"], target: ["Valor deve ser maior que 0"] },
    });
  });

  it("should reject an empty product list", () => {
    expect(parseInput(potassiumSimulationSchema, { ...input, products: [] })).toEqual({
      ok: false,
      fieldErrors: { products: ["Selecione ao menos 1 produto"] },
    });
  });
});

describe("limingSimulationSchema", () => {
  const input = {
    baseSaturation: "45",
    targetBaseSaturation: "70",
    potentialCec: "8,5",
    depthCm: "20",
    products: [
      { productId: "dolomiticLime", prnt: "85", caoPercent: "30", mgoPercent: "18" },
      { productId: "calciticLime", prnt: "90", caoPercent: "42", mgoPercent: "4" },
    ],
  };

  it("should parse a valid simulation", () => {
    const result = parseInput(limingSimulationSchema, input);
    expect(result.ok && result.data.potentialCec).toBe(8.5);
    expect(result.ok && result.data.products[1]?.prnt).toBe(90);
  });

  it("should accept a zero base saturation", () => {
    expect(parseInput(limingSimulationSchema, { ...input, baseSaturation: "0" }).ok).toBe(true);
  });

  it("should validate saturations, CEC and product params", () => {
    const products = [{ ...input.products[0], prnt: "0" }];
    expect(
      parseInput(limingSimulationSchema, {
        ...input,
        baseSaturation: "101",
        targetBaseSaturation: "0",
        potentialCec: "0",
        products,
      }),
    ).toEqual({
      ok: false,
      fieldErrors: {
        baseSaturation: ["Valor deve ser menor ou igual a 100"],
        targetBaseSaturation: ["Valor deve ser maior que 0"],
        potentialCec: ["Valor deve ser maior que 0"],
        "products.0.prnt": ["Valor deve ser maior que 0"],
      },
    });
  });

  it("should flag duplicated lime products", () => {
    const products = [input.products[0], input.products[0]];
    expect(parseInput(limingSimulationSchema, { ...input, products })).toEqual({
      ok: false,
      fieldErrors: { "products.1.productId": ["Produto repetido na lista"] },
    });
  });
});

describe("gypsumSimulationSchema", () => {
  const input = {
    method: "clay50",
    clayPercent: "40",
    subsoilCalcium: "0,4",
    subsoilAluminum: "",
    subsoilAluminumSaturation: "",
    products: [{ productId: "agriculturalGypsum", calciumPercent: "17", sulfurPercent: "14" }],
  };

  it("should parse a valid simulation with optional subsoil values", () => {
    expect(parseInput(gypsumSimulationSchema, input)).toEqual({
      ok: true,
      data: {
        method: "clay50",
        clayPercent: 40,
        subsoilCalcium: 0.4,
        subsoilMagnesium: undefined,
        subsoilPotassium: undefined,
        subsoilAluminum: undefined,
        subsoilAluminumSaturation: undefined,
        products: [{ productId: "agriculturalGypsum", calciumPercent: 17, sulfurPercent: 14 }],
      },
    });
  });

  it("should validate clay and subsoil ranges", () => {
    expect(
      parseInput(gypsumSimulationSchema, {
        ...input,
        clayPercent: "0",
        subsoilCalcium: "-1",
        subsoilAluminum: "-0,1",
        subsoilAluminumSaturation: "100,5",
      }),
    ).toEqual({
      ok: false,
      fieldErrors: {
        clayPercent: ["Valor deve ser maior que 0"],
        subsoilCalcium: ["Valor deve ser maior ou igual a 0"],
        subsoilAluminum: ["Valor deve ser maior ou igual a 0"],
        subsoilAluminumSaturation: ["Valor deve ser menor ou igual a 100"],
      },
    });
  });

  it("should reject more than six gypsum products", () => {
    const products = Array.from({ length: 7 }, () => input.products[0]);
    const result = parseInput(gypsumSimulationSchema, { ...input, products });
    expect(!result.ok && result.fieldErrors.products).toEqual(["Selecione no máximo 6 produtos"]);
  });
});
