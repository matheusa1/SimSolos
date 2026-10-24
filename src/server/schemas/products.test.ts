import { describe, expect, it } from "vitest";
import {
  gypsumProductParamsSchema,
  limeProductParamsSchema,
  phosphorusSourceParamsSchema,
  potassiumSourceParamsSchema,
} from "./products";

type Issue = { path: PropertyKey[]; message: string };
const issuesOf = (result: { error?: { issues: Issue[] } }) =>
  (result.error?.issues ?? []).map((issue) => [issue.path.join("."), issue.message]);

const lime = { productId: "dolomiticLime", prnt: "85", caoPercent: "30", mgoPercent: "18" };
const gypsum = { productId: "agriculturalGypsum", calciumPercent: "17", sulfurPercent: "14" };
const phosphorus = { productId: "tripleSuperphosphate", p2o5Percent: "46", efficiencyPercent: "30" };
const potassium = { productId: "potassiumChloride", k2oPercent: "60", efficiencyPercent: "70" };

describe("limeProductParamsSchema", () => {
  it("should parse edited values into numbers", () => {
    expect(limeProductParamsSchema.parse({ ...lime, prnt: "92,5" })).toEqual({
      productId: "dolomiticLime",
      prnt: 92.5,
      caoPercent: 30,
      mgoPercent: 18,
    });
  });

  it("should reject an unknown product id", () => {
    expect(issuesOf(limeProductParamsSchema.safeParse({ ...lime, productId: "calciticLimeX" }))).toEqual([
      ["productId", "Produto desconhecido"],
    ]);
  });

  it("should reject a product of another kind", () => {
    expect(issuesOf(limeProductParamsSchema.safeParse({ ...lime, productId: "agriculturalGypsum" }))).toEqual([
      ["productId", "Produto desconhecido"],
    ]);
  });

  it("should require the product id", () => {
    expect(issuesOf(limeProductParamsSchema.safeParse({ ...lime, productId: "" }))).toEqual([
      ["productId", "Campo obrigatório"],
    ]);
  });

  it("should reject PRNT 0", () => {
    expect(issuesOf(limeProductParamsSchema.safeParse({ ...lime, prnt: "0" }))).toEqual([
      ["prnt", "Valor deve ser maior que 0"],
    ]);
  });

  it("should accept PRNT 200 and reject above it", () => {
    expect(limeProductParamsSchema.safeParse({ ...lime, prnt: "200" }).success).toBe(true);
    expect(issuesOf(limeProductParamsSchema.safeParse({ ...lime, prnt: "200,1" }))).toEqual([
      ["prnt", "Valor deve ser menor ou igual a 200"],
    ]);
  });

  it("should reject oxide percentages above 100", () => {
    expect(issuesOf(limeProductParamsSchema.safeParse({ ...lime, caoPercent: "101", mgoPercent: "101" }))).toEqual([
      ["caoPercent", "Valor deve ser menor ou igual a 100"],
      ["mgoPercent", "Valor deve ser menor ou igual a 100"],
    ]);
  });

  it("should accept a zero oxide percentage", () => {
    expect(limeProductParamsSchema.safeParse({ ...lime, mgoPercent: "0" }).success).toBe(true);
  });
});

describe("gypsumProductParamsSchema", () => {
  it("should parse valid values", () => {
    expect(gypsumProductParamsSchema.parse(gypsum)).toEqual({
      productId: "agriculturalGypsum",
      calciumPercent: 17,
      sulfurPercent: 14,
    });
  });

  it("should reject calcium 0 and sulfur above 100", () => {
    const edited = { ...gypsum, calciumPercent: 0, sulfurPercent: 101 };
    expect(issuesOf(gypsumProductParamsSchema.safeParse(edited))).toEqual([
      ["calciumPercent", "Valor deve ser maior que 0"],
      ["sulfurPercent", "Valor deve ser menor ou igual a 100"],
    ]);
  });

  it("should reject an unknown product id", () => {
    expect(issuesOf(gypsumProductParamsSchema.safeParse({ ...gypsum, productId: "dolomiticLime" }))).toEqual([
      ["productId", "Produto desconhecido"],
    ]);
  });
});

describe("phosphorusSourceParamsSchema", () => {
  it("should parse valid values", () => {
    expect(phosphorusSourceParamsSchema.parse(phosphorus)).toEqual({
      productId: "tripleSuperphosphate",
      p2o5Percent: 46,
      efficiencyPercent: 30,
    });
  });

  it.each([
    ["0", "Valor deve ser maior que 0"],
    ["101", "Valor deve ser menor ou igual a 100"],
  ])("should reject efficiency %s", (efficiencyPercent, message) => {
    expect(issuesOf(phosphorusSourceParamsSchema.safeParse({ ...phosphorus, efficiencyPercent }))).toEqual([
      ["efficiencyPercent", message],
    ]);
  });

  it("should reject P2O5 0", () => {
    expect(issuesOf(phosphorusSourceParamsSchema.safeParse({ ...phosphorus, p2o5Percent: "0" }))).toEqual([
      ["p2o5Percent", "Valor deve ser maior que 0"],
    ]);
  });
});

describe("potassiumSourceParamsSchema", () => {
  it("should parse valid values", () => {
    expect(potassiumSourceParamsSchema.parse(potassium)).toEqual({
      productId: "potassiumChloride",
      k2oPercent: 60,
      efficiencyPercent: 70,
    });
  });

  it.each([
    ["0", "Valor deve ser maior que 0"],
    ["101", "Valor deve ser menor ou igual a 100"],
  ])("should reject efficiency %s", (efficiencyPercent, message) => {
    expect(issuesOf(potassiumSourceParamsSchema.safeParse({ ...potassium, efficiencyPercent }))).toEqual([
      ["efficiencyPercent", message],
    ]);
  });

  it("should reject K2O above 100", () => {
    expect(issuesOf(potassiumSourceParamsSchema.safeParse({ ...potassium, k2oPercent: "100,5" }))).toEqual([
      ["k2oPercent", "Valor deve ser menor ou igual a 100"],
    ]);
  });
});
