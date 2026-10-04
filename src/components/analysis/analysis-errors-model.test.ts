import { describe, expect, it } from "vitest";
import {
  NO_ANALYSIS_ERRORS,
  configGeneralMessages,
  errorsAt,
  firstErrorTarget,
  hasConfigErrors,
  inputErrorSummary,
} from "./analysis-errors-model";

describe("errorsAt", () => {
  it("looks up the messages of a path", () => {
    expect(errorsAt({ "lime.prnt": ["Obrigatório"] }, "lime.prnt")).toEqual(["Obrigatório"]);
    expect(errorsAt({}, "phosphorus")).toBeUndefined();
  });
});

describe("firstErrorTarget", () => {
  it("is null without errors", () => {
    expect(firstErrorTarget(NO_ANALYSIS_ERRORS)).toBeNull();
  });

  it("prefers the report errors", () => {
    expect(firstErrorTarget({ input: { carbon: ["x"] }, config: { "lime.prnt": ["y"] } })).toBe("input");
  });

  it("points to the settings when only they failed", () => {
    expect(firstErrorTarget({ input: {}, config: { "lime.prnt": ["y"] } })).toBe("config");
  });
});

describe("hasConfigErrors", () => {
  it("reflects the settings errors only", () => {
    expect(hasConfigErrors({ input: { carbon: ["x"] }, config: {} })).toBe(false);
    expect(hasConfigErrors({ input: {}, config: { "potassium.k2oPercent": ["x"] } })).toBe(true);
  });
});

describe("inputErrorSummary", () => {
  it("is null without report errors", () => {
    expect(inputErrorSummary({ input: {}, config: { "lime.prnt": ["x"] } })).toBeNull();
  });

  it("counts a single field", () => {
    expect(inputErrorSummary({ input: { carbon: ["Obrigatório"] }, config: {} })).toEqual({
      fieldsText: "1 campo precisa de correção.",
      messages: [],
    });
  });

  it("counts many fields and lists messages without a visible field once", () => {
    const summary = inputErrorSummary({
      input: { carbon: ["a"], phosphorus: ["b"], "": ["Entrada inválida"], other: ["Entrada inválida"] },
      config: {},
    });
    expect(summary).toEqual({ fieldsText: "2 campos precisam de correção.", messages: ["Entrada inválida"] });
  });

  it("omits the field count when only general messages exist", () => {
    expect(inputErrorSummary({ input: { "": ["Entrada inválida"] }, config: {} })).toEqual({
      fieldsText: null,
      messages: ["Entrada inválida"],
    });
  });
});

describe("configGeneralMessages", () => {
  it("lists only messages not shown in a modal field", () => {
    const messages = configGeneralMessages({
      input: {},
      config: { "lime.prnt": ["a"], "lime.productId": ["b"], phosphorus: ["c"], "": ["c"] },
    });
    expect(messages).toEqual(["c"]);
  });
});
