"use client";

import type { ComponentProps } from "react";
import { FieldError, FieldHint, fieldMessageIds } from "@/components/shared/field-messages";
import { FieldLabel } from "@/components/shared/field-label";
import { Input } from "@/components/ui/input";

type TextFieldProps = Pick<ComponentProps<"input">, "type" | "autoComplete"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onValueChange: (value: string) => void;
};

/** Hint and error ids of a field, with the ARIA attributes that link them to its input. */
function linkMessages(id: string, hint: string | undefined, error: string | undefined) {
  const errors = [error].filter((message) => message !== undefined);
  const { hintId, errorId, hasError, describedBy } = fieldMessageIds(id, hint, errors);
  const aria = { "aria-invalid": hasError || undefined, "aria-describedby": describedBy };
  return { hintId, errorId, errors, aria };
}

/** Required text input of the account forms, with its hint and error linked to it. */
export function TextField({ id, label, hint, error, value, onValueChange, ...inputProps }: TextFieldProps) {
  const { hintId, errorId, errors, aria } = linkMessages(id, hint, error);
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={label} required />
      <Input
        {...inputProps}
        {...aria}
        id={id}
        name={id}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        required
        className="h-10 md:h-8"
      />
      <FieldHint id={hintId} hint={hint} />
      <FieldError id={errorId} error={errors} />
    </div>
  );
}
