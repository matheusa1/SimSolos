import { describe, expect, it } from "vitest";
import { enumField, numberField, optionalNumberField } from "./fields";

const messagesOf = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message) ?? [];

describe("numberField", () => {
  const field = numberField({ min: 0 });

  it("should accept a number as is", () => {
    expect(field.parse(3.28)).toBe(3.28);
  });

  it("should parse a pt-BR decimal comma", () => {
    expect(field.parse("3,28")).toBe(3.28);
  });

  it("should parse a dot decimal", () => {
    expect(field.parse("3.28")).toBe(3.28);
  });

  it("should trim surrounding spaces", () => {
    expect(field.parse("  12 ")).toBe(12);
  });

  it("should reject a string with both dot and comma", () => {
    expect(messagesOf(field.safeParse("1.234,5"))).toEqual(["Informe um número válido"]);
  });

  it("should reject text", () => {
    expect(messagesOf(field.safeParse("abc"))).toEqual(["Informe um número válido"]);
  });

  it("should reject partially numeric text", () => {
    expect(messagesOf(field.safeParse("12abc"))).toEqual(["Informe um número válido"]);
  });

  it.each([NaN, Infinity, -Infinity])("should reject the non-finite number %s", (value) => {
    expect(messagesOf(field.safeParse(value))).toEqual(["Informe um número válido"]);
  });

  it("should reject non-string non-number values", () => {
    expect(messagesOf(field.safeParse(true))).toEqual(["Informe um número válido"]);
  });

  it.each(["", "   ", null, undefined])("should require a value when given %j", (value) => {
    expect(messagesOf(field.safeParse(value))).toEqual(["Campo obrigatório"]);
  });

  it("should reject a value below an inclusive minimum", () => {
    expect(messagesOf(field.safeParse("-1"))).toEqual(["Valor deve ser maior ou igual a 0"]);
  });

  it("should accept a value equal to an inclusive minimum", () => {
    expect(field.parse("0")).toBe(0);
  });

  it("should reject a value equal to an exclusive minimum", () => {
    const positive = numberField({ min: 0, minInclusive: false });
    expect(messagesOf(positive.safeParse(0))).toEqual(["Valor deve ser maior que 0"]);
  });

  it("should reject a value above an inclusive maximum with a pt-BR formatted limit", () => {
    const capped = numberField({ max: 100.5 });
    expect(messagesOf(capped.safeParse(101))).toEqual(["Valor deve ser menor ou igual a 100,5"]);
  });

  it("should reject a value equal to an exclusive maximum", () => {
    const capped = numberField({ max: 14, maxInclusive: false });
    expect(messagesOf(capped.safeParse(14))).toEqual(["Valor deve ser menor que 14"]);
  });
});

describe("optionalNumberField", () => {
  const field = optionalNumberField({ min: 0, max: 100 });

  it.each(["", "  ", null, undefined])("should turn %j into undefined", (value) => {
    expect(field.parse(value)).toBeUndefined();
  });

  it("should still parse and validate a given value", () => {
    expect(field.parse("12,5")).toBe(12.5);
    expect(messagesOf(field.safeParse("101"))).toEqual(["Valor deve ser menor ou igual a 100"]);
  });

  it("should still reject text", () => {
    expect(messagesOf(field.safeParse("x"))).toEqual(["Informe um número válido"]);
  });
});

describe("enumField", () => {
  const field = enumField(["a", "b"] as const);

  it("should accept a listed option", () => {
    expect(field.parse("b")).toBe("b");
  });

  it.each(["", null, undefined])("should require a value when given %j", (value) => {
    expect(messagesOf(field.safeParse(value))).toEqual(["Campo obrigatório"]);
  });

  it("should reject an unlisted option", () => {
    expect(messagesOf(field.safeParse("c"))).toEqual(["Opção inválida"]);
  });

  it("should use a custom required message", () => {
    const custom = enumField(["a"] as const, { requiredMessage: "Selecione" });
    expect(messagesOf(custom.safeParse(""))).toEqual(["Selecione"]);
  });
});
