import { describe, expect, it } from "vitest";
import { fillTemplate, formatLimit } from "./messages";

describe("formatLimit", () => {
  it("should format decimals with a pt-BR comma", () => {
    expect(formatLimit(0.5)).toBe("0,5");
  });

  it("should keep integers without decimals", () => {
    expect(formatLimit(100)).toBe("100");
  });
});

describe("fillTemplate", () => {
  it("should replace every named placeholder", () => {
    expect(fillTemplate("{a} e {b}", { a: "x", b: "y" })).toBe("x e y");
  });

  it("should format numeric values in pt-BR", () => {
    expect(fillTemplate("maior que {min}", { min: 0.25 })).toBe("maior que 0,25");
  });

  it("should leave unknown placeholders untouched", () => {
    expect(fillTemplate("{missing}", {})).toBe("{missing}");
  });
});
