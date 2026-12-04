"use client";

import { FieldLabel } from "@/components/shared/field-label";
import { FieldError, FieldHint, fieldMessageIds } from "@/components/shared/field-messages";
import { TextControl } from "./text-control";

type PropertyFieldProps = {
  id: string;
  label: string;
  hint: string;
  error?: string;
  value: string;
  onValueChange: (value: string) => void;
  required?: boolean;
  multiline?: boolean;
  disabled?: boolean;
};

/** Hint/error ids and the ARIA attributes that link them to the control. */
function linkMessages(id: string, hint: string, error: string | undefined) {
  const errors = error ? [error] : [];
  const { hintId, errorId, hasError, describedBy } = fieldMessageIds(id, hint, errors);
  const aria = { "aria-invalid": hasError || undefined, "aria-describedby": describedBy };
  return { hintId, errorId, errors, aria };
}

/** Text field with its label, hint and error linked to the control. */
export function PropertyField({ id, label, hint, error, value, onValueChange, required, multiline, disabled }: PropertyFieldProps) {
  const { hintId, errorId, errors, aria } = linkMessages(id, hint, error);
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={label} required={required} />
      <TextControl
        {...aria}
        id={id}
        name={id}
        value={value}
        multiline={multiline}
        disabled={disabled}
        aria-required={required || undefined}
        onChange={(event) => onValueChange(event.target.value)}
      />
      <FieldHint id={hintId} hint={hint} />
      <FieldError id={errorId} error={errors} />
    </div>
  );
}
