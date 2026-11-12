"use client";

import { useState, type FormEvent } from "react";
import { useInterpretationOverrides, type InterpretationOverridesState } from "@/components/interpretation-overrides";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { AttributeKey, InterpretationOverrides } from "@/reference-data";
import { interpretationTableViews, type InterpretationTableView } from "./references-view-model";
import {
  createTableDraft,
  setTableDraftValue,
  submitTableDraft,
  tableEditorGroups,
  type RuleChange,
  type TableDraft,
  type TableDraftErrors,
} from "./rule-editor-model";

type Editing = { draft: TableDraft; errors: TableDraftErrors };
type StoreActions = Pick<InterpretationOverridesState, "saveRule" | "restoreRule">;

/** Draft of the table being edited; opening starts from the bounds currently in effect. */
function useEditingDraft(overrides: InterpretationOverrides) {
  const [editing, setEditing] = useState<Editing | null>(null);
  const open = (attribute: AttributeKey) => {
    const draft = createTableDraft(attribute, overrides);
    if (draft !== null) setEditing({ draft, errors: {} });
  };
  const close = () => setEditing(null);
  const setValue = (ruleId: string, index: number, value: string) =>
    setEditing((current) => current && { ...current, draft: setTableDraftValue(current.draft, ruleId, index, value) });
  const setErrors = (errors: TableDraftErrors) => setEditing((current) => current && { ...current, errors });
  return { editing, open, close, setValue, setErrors };
}

type DraftState = ReturnType<typeof useEditingDraft>;

function applyChange(change: RuleChange, actions: StoreActions): void {
  if (change.kind === "save") actions.saveRule(change.ruleId, change.bounds);
  else actions.restoreRule(change.ruleId);
}

/** Saves every band at once (restoring the ones equal to the default); any invalid field keeps the dialog open. */
function submitEditing(state: DraftState, draft: TableDraft, actions: StoreActions): void {
  const outcome = submitTableDraft(draft);
  if (outcome.kind === "invalid") return state.setErrors(outcome.errors);
  outcome.changes.forEach((change) => applyChange(change, actions));
  state.close();
}

function useTableEditor({ overrides, saveRule, restoreRule }: InterpretationOverridesState) {
  const state = useEditingDraft(overrides);
  const draft = state.editing?.draft ?? null;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (draft !== null) submitEditing(state, draft, { saveRule, restoreRule });
  };
  const restore = () => {
    draft?.rules.forEach((rule) => restoreRule(rule.ruleId));
    state.close();
  };
  const groups = state.editing === null ? [] : tableEditorGroups(state.editing.draft, state.editing.errors);
  const setOpen = (isOpen: boolean) => isOpen || state.close();
  const { close, setValue } = state;
  const attribute = draft?.attribute ?? null;
  return { open: state.open, editor: { isOpen: draft !== null, attribute, groups, close, setOpen, setValue, submit, restore } };
}

function editorTitle(tables: readonly InterpretationTableView[], attribute: AttributeKey | null): string {
  const label = tables.find((table) => table.id === attribute)?.attributeLabel ?? "";
  return fillTemplate(ptBR.references.editor.title, { rule: label });
}

/** Interpretation tables card: one table per attribute plus the bound editor of one table at a time. */
export function useInterpretationTables() {
  const store = useInterpretationOverrides();
  const { open, editor } = useTableEditor(store);
  const tables = interpretationTableViews(store.overrides);
  return {
    tables,
    hasCustomized: Object.keys(store.overrides).length > 0,
    restoreAll: store.restoreAll,
    open,
    editor: { ...editor, title: editorTitle(tables, editor.attribute) },
  };
}

export type InterpretationTablesState = ReturnType<typeof useInterpretationTables>;
export type TableEditorState = InterpretationTablesState["editor"];
