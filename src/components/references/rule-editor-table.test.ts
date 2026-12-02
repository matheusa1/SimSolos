import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import {
  createTableDraft,
  restoreTableChanges,
  setTableDraftValue,
  submitTableDraft,
  tableEditorGroups,
  type TableDraft,
} from "./rule-editor-model";

const texts = ptBR.references.editor;
const P_LTE15 = "phosphorus-mehlich1-lte15";
const P_GT60 = "phosphorus-mehlich1-gt60";

function phosphorusDraft(): TableDraft {
  const draft = createTableDraft("phosphorus", {});
  if (draft === null) throw new Error("Expected a phosphorus draft");
  return draft;
}

describe("createTableDraft", () => {
  it("should hold one draft per clay band of the attribute", () => {
    const draft = phosphorusDraft();
    expect(draft.rules.map((rule) => rule.ruleId)).toEqual([
      P_LTE15,
      "phosphorus-mehlich1-gt15lte35",
      "phosphorus-mehlich1-gt35lte60",
      P_GT60,
    ]);
    expect(draft.rules[0]?.values).toEqual(["6", "12", "18", "25"]);
  });

  it("should start from the customized bounds in effect", () => {
    const draft = createTableDraft("phosphorus", { [P_GT60]: [2, 3, 4, 7] });
    expect(draft?.rules[3]?.values).toEqual(["2", "3", "4", "7"]);
  });

  it("should hold a single draft for an attribute without clay bands", () => {
    expect(createTableDraft("phCaCl2", {})?.rules.map((rule) => rule.ruleId)).toEqual(["ph-cacl2"]);
  });

  it("should not create a draft for a table that cannot be edited", () => {
    expect(createTableDraft("clay", {})).toBeNull();
    expect(createTableDraft("sand", {})).toBeNull();
  });
});

describe("tableEditorGroups", () => {
  it("should title each clay band group and keep field ids unique", () => {
    const groups = tableEditorGroups(phosphorusDraft(), {});
    expect(groups.map((group) => group.title)).toEqual([
      `${texts.clayBandGroup} ≤ 15%`,
      `${texts.clayBandGroup} > 15% e ≤ 35%`,
      `${texts.clayBandGroup} > 35% e ≤ 60%`,
      `${texts.clayBandGroup} > 60%`,
    ]);
    expect(groups[0]?.fields[0]).toMatchObject({ id: `rule-bound-${P_LTE15}-0`, value: "6" });
  });

  it("should leave the group untitled without clay bands", () => {
    const draft = createTableDraft("phCaCl2", {});
    expect(draft && tableEditorGroups(draft, {})[0]?.title).toBeNull();
  });

  it("should attach the errors of each rule to its fields", () => {
    const groups = tableEditorGroups(phosphorusDraft(), { [P_GT60]: [null, "Erro", null, null] });
    expect(groups[3]?.fields.map((field) => field.error)).toEqual([undefined, ["Erro"], undefined, undefined]);
  });
});

describe("submitTableDraft", () => {
  it("should save changed bands and restore the ones equal to the default", () => {
    const draft = setTableDraftValue(phosphorusDraft(), P_GT60, 3, "7");
    expect(submitTableDraft(draft)).toEqual({
      kind: "apply",
      changes: [
        { ruleId: P_LTE15, kind: "restore" },
        { ruleId: "phosphorus-mehlich1-gt15lte35", kind: "restore" },
        { ruleId: "phosphorus-mehlich1-gt35lte60", kind: "restore" },
        { ruleId: P_GT60, kind: "save", bounds: [2, 3, 4, 7] },
      ],
    });
  });

  it("should apply nothing while any band is invalid", () => {
    const draft = setTableDraftValue(setTableDraftValue(phosphorusDraft(), P_GT60, 3, "7"), P_LTE15, 1, "5");
    expect(submitTableDraft(draft)).toEqual({
      kind: "invalid",
      errors: { [P_LTE15]: [null, texts.notAscending, null, null] },
    });
  });
});

describe("restoreTableChanges", () => {
  it("CA20: restores every band of the table being edited", () => {
    expect(restoreTableChanges(phosphorusDraft())).toEqual([
      { ruleId: P_LTE15, kind: "restore" },
      { ruleId: "phosphorus-mehlich1-gt15lte35", kind: "restore" },
      { ruleId: "phosphorus-mehlich1-gt35lte60", kind: "restore" },
      { ruleId: P_GT60, kind: "restore" },
    ]);
  });
});
