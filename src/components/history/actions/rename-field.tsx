"use client";

import type { ComponentProps } from "react";
import { useFocusOnMount } from "@/components/auth/forms/use-focus-on-mount";
import { FieldError, FieldHint, fieldMessageIds } from "@/components/shared/field-messages";
import { FieldLabel } from "@/components/shared/field-label";
import { Input } from "@/components/ui/input";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { ANALYSIS_NAME_MAX_LENGTH } from "@/server/history/fields";

const texts = ptBR.history.rename;
const HINT = fillTemplate(texts.hint, { max: ANALYSIS_NAME_MAX_LENGTH });

type RenameFieldProps = {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
  error?: string;
  isPending: boolean;
};

/** Hint and error ids, with the ARIA attributes that link them to the input. */
function linkMessages(id: string, error: string | undefined) {
  const errors = [error].filter((message) => message !== undefined);
  const { hintId, errorId, hasError, describedBy } = fieldMessageIds(id, HINT, errors);
  return { hintId, errorId, errors, aria: { "aria-invalid": hasError || undefined, "aria-describedby": describedBy } };
}

export function RenameField({ id, value, onValueChange, error, isPending }: RenameFieldProps) {
  const { hintId, errorId, errors, aria } = linkMessages(id, error);
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={texts.field} />
      <NameInput {...aria} id={id} value={value} readOnly={isPending} onValueChange={onValueChange} />
      <FieldHint id={hintId} hint={HINT} />
      <FieldError id={errorId} error={errors} />
    </div>
  );
}

type NameInputProps = Pick<ComponentProps<"input">, "readOnly" | "aria-invalid" | "aria-describedby"> & {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
};

/** Optional name input; it takes focus when the form opens. */
function NameInput({ id, value, onValueChange, ...inputProps }: NameInputProps) {
  const ref = useFocusOnMount();
  return (
    <Input
      {...inputProps}
      ref={ref}
      id={id}
      name={id}
      autoComplete="off"
      value={value}
      onChange={(event) => onValueChange(event.target.value)}
      className="h-10 md:h-8"
    />
  );
}
