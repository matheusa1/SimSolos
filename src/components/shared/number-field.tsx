"use client";

import type * as React from "react";
import { Input } from "@/components/ui/input";
import { buildDescribedBy } from "./described-by";
import { FieldError, FieldHint, fieldMessageIds } from "./field-messages";
import { FieldLabel } from "./field-label";

export type NumberFieldProps = {
  id: string;
  name: string;
  label: string;
  unit?: string;
  hint?: string;
  error?: string[];
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Value derived from other fields rather than typed or read from a file. */
  calculated?: boolean;
};

/** Decimal input kept as a string; the server parses comma decimals. */
export function NumberField({ id, name, label, unit, hint, error, required, value, onChange, placeholder, disabled, calculated }: NumberFieldProps) {
  const { hintId, errorId, hasError, describedBy } = fieldMessageIds(id, hint, error);
  const unitId = `${id}-unit`;
  const inputDescribedBy = buildDescribedBy(id, unit, calculated, describedBy);
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value);

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={label} required={required} calculated={calculated} />
      <div className="flex items-stretch has-data-[slot=unit-addon]:*:data-[slot=input]:rounded-r-none">
        <Input
          id={id}
          name={name}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          aria-invalid={hasError || undefined}
          aria-describedby={inputDescribedBy}
          className="h-10 md:h-8"
        />
        <UnitAddon id={unitId} unit={unit} />
      </div>
      <FieldHint id={hintId} hint={hint} />
      <FieldError id={errorId} error={error} />
    </div>
  );
}

function UnitAddon({ id, unit }: { id: string; unit?: string }) {
  if (!unit) return null;
  return (
    <span
      id={id}
      data-slot="unit-addon"
      className="flex shrink-0 items-center rounded-r-lg border border-l-0 border-input bg-muted px-2.5 text-sm text-muted-foreground"
    >
      {unit}
    </span>
  );
}
