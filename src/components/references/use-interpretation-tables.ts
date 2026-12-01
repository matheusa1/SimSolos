"use client";

import { useRef, useState } from "react";
import { useInterpretationOverrides, type InterpretationOverridesState } from "@/components/interpretation-overrides";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { AttributeKey } from "@/reference-data";
import { interpretationTableViews, type InterpretationTableView } from "./references-view-model";
import { restoreAllUpdate, tablesControls, type RestoreAllUpdate } from "./tables-controls-model";
import { useTableEditor } from "./use-table-editor";

function editorTitle(tables: readonly InterpretationTableView[], attribute: AttributeKey | null): string {
  const label = tables.find((table) => table.id === attribute)?.attributeLabel ?? "";
  return fillTemplate(ptBR.references.editor.title, { rule: label });
}

const IDLE: RestoreAllUpdate = { failure: null, announcement: "", moveFocus: false };

/**
 * "Restaurar todos": announced on success with focus moved to the card title (the button goes
 * away), or the reason in pt-BR when the account could not be changed (CA23).
 */
function useRestoreAll(store: Pick<InterpretationOverridesState, "restoreAll">) {
  const [update, setUpdate] = useState(IDLE);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const restoreAll = async () => {
    // Cleared first, so that an identical new message is shown, and read, again.
    setUpdate(IDLE);
    const next = restoreAllUpdate(await store.restoreAll());
    if (next === null) return;
    setUpdate(next);
    if (next.moveFocus) titleRef.current?.focus();
  };
  return { restoreAll: () => void restoreAll(), restoreAllFailure: update.failure, restoreAllAnnouncement: update.announcement, titleRef };
}

/** Interpretation tables card: one table per attribute plus the bound editor of one table at a time. */
export function useInterpretationTables() {
  const store = useInterpretationOverrides();
  const { open, editor } = useTableEditor(store);
  const tables = interpretationTableViews(store.overrides);
  return {
    tables,
    hasCustomized: Object.keys(store.overrides).length > 0,
    ...useRestoreAll(store),
    ...tablesControls({ availability: store.availability, saving: store.saving, isEditorOpen: editor.isOpen }),
    open,
    editor: { ...editor, title: editorTitle(tables, editor.attribute) },
  };
}

export type InterpretationTablesState = ReturnType<typeof useInterpretationTables>;
export type TableEditorState = InterpretationTablesState["editor"];
