"use client";

import { RotateCcw } from "lucide-react";
import { NumberField } from "@/components/shared/number-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import type { TableEditorField, TableEditorGroup } from "./rule-editor-model";
import type { TableEditorState } from "./use-interpretation-tables";

const texts = ptBR.references.editor;

type OnBoundChange = (ruleId: string, index: number, value: string) => void;

/** Bounds of one interpretation table. Closing (Cancelar, Esc, backdrop) discards the typed values. */
export function RuleEditorDialog({ editor }: { editor: TableEditorState }) {
  return (
    <Dialog open={editor.isOpen} onOpenChange={editor.setOpen}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <form noValidate onSubmit={editor.submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{editor.title}</DialogTitle>
            <DialogDescription>{texts.description}</DialogDescription>
          </DialogHeader>
          {editor.groups.map((group) => (
            <BoundGroup key={group.ruleId} group={group} onChange={editor.setValue} />
          ))}
          <DialogFooter className="sm:justify-between">
            <Button type="button" variant="ghost" onClick={editor.restore} className="h-10 md:h-8">
              <RotateCcw aria-hidden="true" />
              {texts.restoreRule}
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={editor.close} className="h-10 md:h-8">
                {texts.cancel}
              </Button>
              <Button type="submit" className="h-10 md:h-8">
                {texts.save}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BoundGroup({ group, onChange }: { group: TableEditorGroup; onChange: OnBoundChange }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <GroupLegend title={group.title} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {group.fields.map((field) => (
          <BoundField key={field.id} ruleId={group.ruleId} field={field} onChange={onChange} />
        ))}
      </div>
    </fieldset>
  );
}

function GroupLegend({ title }: { title: string | null }) {
  if (title === null) return null;
  return <legend className="mb-1 text-sm font-semibold">{title}</legend>;
}

type BoundFieldProps = { ruleId: string; field: TableEditorField; onChange: OnBoundChange };

function BoundField({ ruleId, field, onChange }: BoundFieldProps) {
  const handleChange = (value: string) => onChange(ruleId, field.index, value);
  return (
    <NumberField
      id={field.id}
      name={field.id}
      label={field.label}
      unit={field.unit}
      error={field.error}
      required
      value={field.value}
      onChange={handleChange}
    />
  );
}
