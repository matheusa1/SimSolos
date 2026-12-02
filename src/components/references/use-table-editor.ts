"use client";

import { useState, type FormEvent } from "react";
import { mutationFeedback, type MutationFeedback } from "@/components/account-data/model/mutation-outcome";
import type { InterpretationOverridesState } from "@/components/interpretation-overrides";
import type { AttributeKey, InterpretationOverrides } from "@/reference-data";
import {
  createTableDraft,
  restoreTableChanges,
  setTableDraftValue,
  submitTableDraft,
  tableEditorGroups,
  type RuleChange,
  type TableDraft,
  type TableDraftErrors,
} from "./rule-editor-model";
import { shouldCloseEditor } from "./tables-controls-model";

/** `failure`: why the last save did not reach the account, in pt-BR (CA23). */
type Editing = { draft: TableDraft; errors: TableDraftErrors; failure: string | null };

/** Draft of the table being edited; opening starts from the bounds currently in effect. */
function useEditingDraft(overrides: InterpretationOverrides) {
  const [editing, setEditing] = useState<Editing | null>(null);
  const open = (attribute: AttributeKey) => {
    const draft = createTableDraft(attribute, overrides);
    if (draft !== null) setEditing({ draft, errors: {}, failure: null });
  };
  const update = (change: Partial<Editing>) => setEditing((current) => current && { ...current, ...change });
  const setValue = (ruleId: string, index: number, value: string) =>
    setEditing((current) => current && { ...current, draft: setTableDraftValue(current.draft, ruleId, index, value) });
  return { editing, open, close: () => setEditing(null), setValue, update };
}

type DraftState = ReturnType<typeof useEditingDraft>;
type Store = Pick<InterpretationOverridesState, "overrides" | "apply" | "saving">;

/** The dialog closes only once the change is saved; a failure keeps it open with the reason. */
function settle(state: DraftState, feedback: MutationFeedback): void {
  if (feedback.kind === "done") state.close();
  else if (feedback.kind === "failed") state.update({ failure: feedback.message });
}

/** The previous failure is cleared first, so that an identical new one is shown, and read, again. */
async function applyChanges(state: DraftState, store: Store, changes: readonly RuleChange[]): Promise<void> {
  state.update({ failure: null });
  settle(state, mutationFeedback(await store.apply(changes)));
}

/** Bound editor of one table at a time; every band is saved at once (restoring the ones equal to the default). */
export function useTableEditor(store: Store) {
  const state = useEditingDraft(store.overrides);
  const draft = state.editing?.draft ?? null;
  const run = (changes: readonly RuleChange[]) => applyChanges(state, store, changes);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (draft === null) return;
    const outcome = submitTableDraft(draft);
    if (outcome.kind === "invalid") state.update({ errors: outcome.errors, failure: null });
    else void run(outcome.changes);
  };
  const restore = () => draft !== null && void run(restoreTableChanges(draft));
  const groups = state.editing === null ? [] : tableEditorGroups(state.editing.draft, state.editing.errors);
  const setOpen = (isOpen: boolean) => shouldCloseEditor(isOpen, store.saving) && state.close();
  const failure = state.editing?.failure ?? null;
  const editor = { isOpen: draft !== null, attribute: draft?.attribute ?? null, groups, close: state.close, setOpen, setValue: state.setValue, submit, restore };
  return { open: state.open, editor: { ...editor, isSaving: store.saving, failure } };
}
