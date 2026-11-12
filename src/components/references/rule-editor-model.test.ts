import { describe, expect, it } from "vitest";
import { applyOverrides, interpretationRules } from "@/reference-data";
import { ptBR } from "@/i18n/pt-BR";
import {
  createRuleDraft,
  defaultRuleOf,
  effectiveRuleOf,
  ruleBoundFields,
  ruleEditorFields,
  setDraftValue,
  submitRuleDraft,
} from "./rule-editor-model";

const texts = ptBR.references.editor;
const validation = ptBR.validation;

const ruleById = (id: string, rules = interpretationRules) => {
  const rule = rules.find((candidate) => candidate.id === id);
  if (!rule) throw new Error(`Missing rule ${id}`);
  return rule;
};

const ph = ruleById("ph-cacl2");

function draftWith(values: string[]) {
  return values.reduce((draft, value, index) => setDraftValue(draft, index, value), createRuleDraft(ph));
}

describe("createRuleDraft", () => {
  it("should start from the bounds shown, with a decimal comma", () => {
    expect(createRuleDraft(ph).values).toEqual(["4,3", "5", "5,5", "6"]);
  });

  it("should start from the customized bounds when the rule is customized", () => {
    const custom = ruleById("ph-cacl2", applyOverrides(interpretationRules, { "ph-cacl2": [4.5, 5, 5.5, 6] }));
    expect(createRuleDraft(custom).values[0]).toBe("4,5");
  });
});

describe("ruleBoundFields", () => {
  it("should label each bound by the class it closes", () => {
    const fields = ruleBoundFields(ph);
    expect(fields).toHaveLength(4);
    expect(fields[0]?.label).toBe(`${texts.boundLabelPrefix} ${ptBR.common.classes.veryHighAcidity}`);
    expect(fields[0]?.unit).toBe(ptBR.common.units.pH);
  });
});

describe("submitRuleDraft", () => {
  it("should save valid bounds typed with comma or dot", () => {
    expect(submitRuleDraft(ph, draftWith(["4,5", "5.0", "5,5", "6"]))).toEqual({
      kind: "save",
      bounds: [4.5, 5, 5.5, 6],
    });
  });

  it("should restore when the bounds equal the default", () => {
    expect(submitRuleDraft(ph, createRuleDraft(ph))).toEqual({ kind: "restore" });
  });

  it("should report each invalid field", () => {
    const outcome = submitRuleDraft(ph, draftWith(["", "abc", "-1", "15"]));
    expect(outcome).toEqual({
      kind: "invalid",
      errors: [validation.required, validation.notANumber, "Valor deve ser maior que 0", "Valor deve ser menor ou igual a 14"],
    });
  });

  it("should require each bound to be greater than the previous one", () => {
    const outcome = submitRuleDraft(ph, draftWith(["4,3", "4", "4", "6"]));
    expect(outcome.kind).toBe("invalid");
    if (outcome.kind === "invalid") {
      expect(outcome.errors).toEqual([null, texts.notAscending, texts.notAscending, null]);
    }
  });

  it("should cap percent rules at 100", () => {
    const rule = ruleById("base-saturation");
    const draft = setDraftValue(createRuleDraft(rule), 3, "101");
    const outcome = submitRuleDraft(rule, draft);
    expect(outcome.kind === "invalid" && outcome.errors[3]).toBe("Valor deve ser menor ou igual a 100");
  });

  it("should not accept more decimals than the unit shows", () => {
    const outcome = submitRuleDraft(ph, draftWith(["4,35", "5", "5,5", "6"]));
    expect(outcome.kind === "invalid" && outcome.errors[0]).toBe("Use no máximo 1 casa decimal");
  });
});

describe("defaultRuleOf and effectiveRuleOf", () => {
  it("should find the default rule and the rule in effect", () => {
    const overrides = { "ph-cacl2": [4.5, 5, 5.5, 6] };
    expect(defaultRuleOf("ph-cacl2")).toBe(ph);
    expect(effectiveRuleOf("ph-cacl2", overrides)?.classes[0]?.interval.max).toBe(4.5);
    expect(effectiveRuleOf("potassium", overrides)).toBe(ruleById("potassium"));
    expect(defaultRuleOf("unknown")).toBeNull();
    expect(effectiveRuleOf("unknown", overrides)).toBeNull();
  });
});

describe("ruleEditorFields", () => {
  it("should pair each bound field with its text and message", () => {
    const fields = ruleEditorFields(ph, ["4,3", "x", "5,5", "6"], [null, "Erro", null, null]);
    expect(fields.map((field) => [field.value, field.error])).toEqual([
      ["4,3", undefined],
      ["x", ["Erro"]],
      ["5,5", undefined],
      ["6", undefined],
    ]);
  });
});
