"use client";

import { useState, type FormEvent } from "react";
import { useInterpretationOverrides, type InterpretationOverridesState } from "@/components/interpretation-overrides";
import type { InterpretationOverrides, InterpretationRule } from "@/reference-data";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { interpretationRuleViews, type InterpretationRuleView } from "./references-view-model";
import {
  createRuleDraft,
  defaultRuleOf,
  effectiveRuleOf,
  setDraftValue,
  ruleEditorFields,
  submitRuleDraft,
  type RuleDraft,
  type RuleEditorField,
} from "./rule-editor-model";

type Editing = { draft: RuleDraft; errors: (string | null)[] };

/** Draft of the rule being edited; opening starts from the bounds currently in effect. */
function useEditingDraft(overrides: InterpretationOverrides) {
  const [editing, setEditing] = useState<Editing | null>(null);
  const open = (ruleId: string) => {
    const effective = effectiveRuleOf(ruleId, overrides);
    if (effective !== null) setEditing({ draft: createRuleDraft(effective), errors: [] });
  };
  const close = () => setEditing(null);
  const setValue = (index: number, value: string) =>
    setEditing((current) => current && { ...current, draft: setDraftValue(current.draft, index, value) });
  const setErrors = (errors: (string | null)[]) => setEditing((current) => current && { ...current, errors });
  return { editing, open, close, setValue, setErrors };
}

type DraftState = ReturnType<typeof useEditingDraft>;
type StoreActions = Pick<InterpretationOverridesState, "saveRule" | "restoreRule">;

/** Saves valid bounds (or restores when they equal the default); invalid fields keep the dialog open. */
function submitEditing(rule: InterpretationRule, state: DraftState, draft: RuleDraft, actions: StoreActions): void {
  const outcome = submitRuleDraft(rule, draft);
  if (outcome.kind === "invalid") return state.setErrors(outcome.errors);
  if (outcome.kind === "save") actions.saveRule(rule.id, outcome.bounds);
  else actions.restoreRule(rule.id);
  state.close();
}

function editorFieldsOf(rule: InterpretationRule | null, editing: Editing | null): RuleEditorField[] {
  if (rule === null || editing === null) return [];
  return ruleEditorFields(rule, editing.draft.values, editing.errors);
}

function useRuleEditor({ overrides, saveRule, restoreRule }: InterpretationOverridesState) {
  const state = useEditingDraft(overrides);
  const draft = state.editing?.draft ?? null;
  const rule = draft === null ? null : defaultRuleOf(draft.ruleId);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (rule !== null && draft !== null) submitEditing(rule, state, draft, { saveRule, restoreRule });
  };
  const restore = () => {
    if (rule !== null) restoreRule(rule.id);
    state.close();
  };
  const fields = editorFieldsOf(rule, state.editing);
  const setOpen = (isOpen: boolean) => isOpen || state.close();
  const { close, setValue } = state;
  return {
    open: state.open,
    editor: { isOpen: rule !== null, ruleId: rule?.id ?? null, fields, close, setOpen, setValue, submit, restore },
  };
}

function editorTitle(rules: readonly InterpretationRuleView[], ruleId: string | null): string {
  const name = rules.find((rule) => rule.id === ruleId)?.name ?? "";
  return fillTemplate(ptBR.references.editor.title, { rule: name });
}

/** Interpretation tables card: rule blocks in effect plus the bound editor of one rule at a time. */
export function useInterpretationTables() {
  const store = useInterpretationOverrides();
  const { open, editor } = useRuleEditor(store);
  const rules = interpretationRuleViews(store.overrides);
  return {
    rules,
    hasCustomized: Object.keys(store.overrides).length > 0,
    restoreAll: store.restoreAll,
    open,
    editor: { ...editor, title: editorTitle(rules, editor.ruleId) },
  };
}

export type InterpretationTablesState = ReturnType<typeof useInterpretationTables>;
export type RuleEditorState = InterpretationTablesState["editor"];
