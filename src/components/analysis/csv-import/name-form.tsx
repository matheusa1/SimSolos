"use client";

import type { KeyboardEvent } from "react";
import { useFocusOnMount } from "@/components/auth/forms/use-focus-on-mount";
import {
  FieldError,
  fieldMessageIds,
} from "@/components/shared/field-messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ptBR } from "@/i18n/pt-BR";
import type { NameEditorProps } from "./name-editor";
import type { NameEditorState } from "./use-name-editor";

const texts = ptBR.csvImport.samples.rename;

type Props = NameEditorProps & { editor: NameEditorState };

const errorsFor = (refused: boolean): string[] =>
  refused ? [texts.blank] : [];

function RefusedError({ id, refused }: { id: string; refused: boolean }) {
  return (
    <div role="alert" className="empty:sr-only">
      <FieldError id={id} error={errorsFor(refused)} />
    </div>
  );
}

function NameInput({ id, maxLength, editor }: Props) {
  const ref = useFocusOnMount();
  const { errorId, describedBy } = fieldMessageIds(
    id,
    undefined,
    errorsFor(editor.refused),
  );
  return (
    <>
      <Input
        ref={ref}
        id={id}
        autoComplete="off"
        maxLength={maxLength}
        value={editor.draft ?? ""}
        onChange={(event) => editor.setDraft(event.target.value)}
        aria-invalid={editor.refused || undefined}
        aria-describedby={describedBy}
        className="h-10 md:h-8"
      />
      <RefusedError id={errorId} refused={editor.refused} />
    </>
  );
}

function FormButtons({ onCancel }: { onCancel: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="submit" className="h-10 md:h-8">
        {texts.save}
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={onCancel}
        className="h-10 md:h-8"
      >
        {texts.cancel}
      </Button>
    </div>
  );
}

/** Rendered only while editing; Escape cancels. */
export function NameForm(props: Props) {
  const { editor } = props;
  if (editor.draft === null) return null;
  const cancelOnEscape = (event: KeyboardEvent) => {
    if (event.key === "Escape") editor.close();
  };
  return (
    <form
      noValidate
      onSubmit={editor.submit}
      onKeyDown={cancelOnEscape}
      className={`flex min-w-0 flex-col gap-2 rounded-md border bg-popover p-3 shadow-md ${props.compact ? "w-64 max-w-[calc(100vw-2rem)]" : "w-full basis-full"}`}
    >
      <Label htmlFor={props.id}>{props.fieldLabel}</Label>
      <NameInput {...props} />
      <FormButtons onCancel={editor.close} />
    </form>
  );
}
