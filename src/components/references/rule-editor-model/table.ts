import { ptBR } from "@/i18n/pt-BR";
import {
  applyOverrides,
  interpretationRules,
  isEditableRule,
  type AttributeKey,
  type InterpretationOverrides,
  type InterpretationRule,
} from "@/reference-data";
import { createRuleDraft, setDraftValue, type RuleDraft } from "./draft";
import { ruleEditorFields, type RuleEditorField } from "./fields";
import { submitRuleDraft, type RuleDraftOutcome } from "./submit";

const { common, references } = ptBR;

/** Drafts of every rule of one attribute (one per clay band for phosphorus). */
export type TableDraft = { attribute: AttributeKey; rules: RuleDraft[] };

export type TableDraftErrors = Record<string, (string | null)[]>;

export type RuleChange = { ruleId: string; kind: "restore" } | { ruleId: string; kind: "save"; bounds: number[] };

export type TableDraftOutcome = { kind: "apply"; changes: RuleChange[] } | { kind: "invalid"; errors: TableDraftErrors };

export type TableEditorField = RuleEditorField & { id: string };

export type TableEditorGroup = { ruleId: string; title: string | null; fields: TableEditorField[] };

const rulesOf = (rules: readonly InterpretationRule[], attribute: AttributeKey) =>
  rules.filter((rule) => rule.attribute === attribute);

const defaultRule = (ruleId: string) => interpretationRules.find((rule) => rule.id === ruleId);

/** Null when the attribute has no rule or any of its rules is fixed (clay). */
export function createTableDraft(attribute: AttributeKey, overrides: InterpretationOverrides): TableDraft | null {
  const rules = rulesOf(applyOverrides(interpretationRules, overrides), attribute);
  if (rules.length === 0 || !rules.every(isEditableRule)) return null;
  return { attribute, rules: rules.map(createRuleDraft) };
}

export function setTableDraftValue(draft: TableDraft, ruleId: string, index: number, value: string): TableDraft {
  return {
    ...draft,
    rules: draft.rules.map((rule) => (rule.ruleId === ruleId ? setDraftValue(rule, index, value) : rule)),
  };
}

function toChange(ruleId: string, outcome: Exclude<RuleDraftOutcome, { kind: "invalid" }>): RuleChange {
  if (outcome.kind === "save") return { ruleId, kind: "save", bounds: outcome.bounds };
  return { ruleId, kind: "restore" };
}

/** Every band is validated; nothing is applied while one of them has an invalid field. */
export function submitTableDraft(draft: TableDraft): TableDraftOutcome {
  const changes: RuleChange[] = [];
  const errors: TableDraftErrors = {};
  for (const ruleDraft of draft.rules) {
    const rule = defaultRule(ruleDraft.ruleId);
    if (rule === undefined) continue;
    const outcome = submitRuleDraft(rule, ruleDraft);
    if (outcome.kind === "invalid") errors[rule.id] = outcome.errors;
    else changes.push(toChange(rule.id, outcome));
  }
  return Object.keys(errors).length > 0 ? { kind: "invalid", errors } : { kind: "apply", changes };
}

/** "Restaurar padrão" of the dialog: every band of the table goes back to the default. */
export function restoreTableChanges(draft: TableDraft): RuleChange[] {
  return draft.rules.map((rule) => ({ ruleId: rule.ruleId, kind: "restore" }));
}

function groupTitle(rule: InterpretationRule): string | null {
  const band = rule.conditions.clayBand;
  return band === undefined ? null : `${references.editor.clayBandGroup} ${common.clayBands[band]}`;
}

/** Fields of each rule of the table, titled by clay band when the attribute has bands. */
export function tableEditorGroups(draft: TableDraft, errors: TableDraftErrors): TableEditorGroup[] {
  return draft.rules.flatMap((ruleDraft) => {
    const rule = defaultRule(ruleDraft.ruleId);
    if (rule === undefined) return [];
    const fields = ruleEditorFields(rule, ruleDraft.values, errors[rule.id] ?? []).map((field) => ({
      ...field,
      id: `rule-bound-${rule.id}-${field.index}`,
    }));
    return [{ ruleId: rule.id, title: groupTitle(rule), fields }];
  });
}
