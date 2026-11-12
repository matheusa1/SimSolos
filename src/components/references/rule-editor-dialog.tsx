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
import type { RuleEditorField } from "./rule-editor-model";
import type { InterpretationTablesState } from "./use-interpretation-tables";

const texts = ptBR.references.editor;

type RuleEditor = InterpretationTablesState["editor"];

/** Bounds of one interpretation rule. Closing (Cancelar, Esc, backdrop) discards the typed values. */
export function RuleEditorDialog({ editor }: { editor: RuleEditor }) {
  return (
    <Dialog open={editor.isOpen} onOpenChange={editor.setOpen}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <form noValidate onSubmit={editor.submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{editor.title}</DialogTitle>
            <DialogDescription>{texts.description}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {editor.fields.map((field) => (
              <BoundField key={field.index} field={field} onChange={editor.setValue} />
            ))}
          </div>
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

type BoundFieldProps = { field: RuleEditorField; onChange: (index: number, value: string) => void };

function BoundField({ field, onChange }: BoundFieldProps) {
  const handleChange = (value: string) => onChange(field.index, value);
  return (
    <NumberField
      id={`rule-bound-${field.index}`}
      name={`bound-${field.index}`}
      label={field.label}
      unit={field.unit}
      error={field.error}
      required
      value={field.value}
      onChange={handleChange}
    />
  );
}
