import { describe, expect, it } from "vitest";

import {
  formulaStep,
  mergeSteps,
  noteStep,
  renderFormula,
  renderSubstitution,
  traced,
} from "./trace";

const format = (value: number): string => value.toFixed(2).replace(".", ",");

const baseSumStep = () =>
  formulaStep({
    key: "indicators.baseSum",
    expression: "{Ca²⁺} + {Mg²⁺} + {K⁺}",
    inputs: [
      { symbol: "Ca²⁺", value: 2.1, unit: "cmolc/dm3" },
      { symbol: "Mg²⁺", value: 1, unit: "cmolc/dm3" },
      { symbol: "K⁺", value: 0.18, unit: "cmolc/dm3" },
    ],
    result: { symbol: "SB", value: 3.28, unit: "cmolc/dm3" },
  });

describe("formulaStep", () => {
  it("should build a formula step with kind formula and given fields", () => {
    const step = formulaStep({
      key: "k",
      expression: "{a}",
      inputs: [{ symbol: "a", value: 1, unit: "none" }],
      result: { symbol: "r", value: 1, unit: "none" },
      sourceIds: ["src1"],
      assumptionKey: "assume.x",
    });

    expect(step).toEqual({
      kind: "formula",
      key: "k",
      expression: "{a}",
      inputs: [{ symbol: "a", value: 1, unit: "none" }],
      result: { symbol: "r", value: 1, unit: "none" },
      sourceIds: ["src1"],
      assumptionKey: "assume.x",
    });
  });

  it("should throw when a placeholder has no matching input", () => {
    expect(() =>
      formulaStep({
        key: "k",
        expression: "{a} + {b}",
        inputs: [{ symbol: "a", value: 1, unit: "none" }],
        result: { symbol: "r", value: 1, unit: "none" },
      }),
    ).toThrow(/missing input.*"b"/i);
  });

  it("should throw when an input is not used in the expression", () => {
    expect(() =>
      formulaStep({
        key: "k",
        expression: "{a}",
        inputs: [
          { symbol: "a", value: 1, unit: "none" },
          { symbol: "c", value: 2, unit: "none" },
        ],
        result: { symbol: "r", value: 1, unit: "none" },
      }),
    ).toThrow(/unused input.*"c"/i);
  });
});

describe("renderFormula", () => {
  it("should render result symbol and expression without braces", () => {
    expect(renderFormula(baseSumStep())).toBe("SB = Ca²⁺ + Mg²⁺ + K⁺");
  });

  it("should support symbols containing spaces and plus signs", () => {
    const step = formulaStep({
      key: "indicators.ctc",
      expression: "{SB} + {H + Al}",
      inputs: [
        { symbol: "SB", value: 3.28, unit: "cmolc/dm3" },
        { symbol: "H + Al", value: 4, unit: "cmolc/dm3" },
      ],
      result: { symbol: "T", value: 7.28, unit: "cmolc/dm3" },
    });

    expect(renderFormula(step)).toBe("T = SB + H + Al");
  });
});

describe("renderSubstitution", () => {
  it("should replace placeholders with formatted input values", () => {
    expect(renderSubstitution(baseSumStep(), format)).toBe("2,10 + 1,00 + 0,18");
  });

  it("should replace every occurrence of a repeated placeholder", () => {
    const step = formulaStep({
      key: "k",
      expression: "100 × {SB} / ({SB} + {H + Al})",
      inputs: [
        { symbol: "SB", value: 3, unit: "cmolc/dm3" },
        { symbol: "H + Al", value: 1, unit: "cmolc/dm3" },
      ],
      result: { symbol: "V%", value: 75, unit: "percent" },
    });

    expect(renderSubstitution(step, format)).toBe("100 × 3,00 / (3,00 + 1,00)");
  });

  it("should pass the input unit to the formatter", () => {
    const step = formulaStep({
      key: "k",
      expression: "{P} × {d}",
      inputs: [
        { symbol: "P", value: 5, unit: "mg/dm3" },
        { symbol: "d", value: 20, unit: "cm" },
      ],
      result: { symbol: "x", value: 100, unit: "none" },
    });

    expect(renderSubstitution(step, (v, u) => `${v} ${u}`)).toBe("5 mg/dm3 × 20 cm");
  });
});

describe("noteStep", () => {
  it("should build a note step with params", () => {
    expect(noteStep("liming.noNeed", { v: 70 })).toEqual({
      kind: "note",
      key: "liming.noNeed",
      params: { v: 70 },
    });
  });

  it("should omit params when not given", () => {
    expect(noteStep("liming.noNeed")).toEqual({ kind: "note", key: "liming.noNeed" });
  });
});

describe("traced and mergeSteps", () => {
  it("should wrap a value with its steps", () => {
    const steps = [noteStep("a")];
    expect(traced(42, steps)).toEqual({ value: 42, steps });
  });

  it("should concatenate steps from traced values and arrays in order", () => {
    const a = noteStep("a");
    const b = noteStep("b");
    const c = noteStep("c");
    const d = noteStep("d");

    expect(mergeSteps(traced(1, [a, b]), [c], traced("x", []), [d])).toEqual([a, b, c, d]);
  });

  it("should return an empty list when nothing is given", () => {
    expect(mergeSteps()).toEqual([]);
  });
});
