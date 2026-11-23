"use client";

import { NumberField } from "@/components/shared/number-field";
import { SelectField } from "@/components/shared/select-field";
import type { ProductKind } from "@/reference-data";
import type { FieldErrors } from "@/server/schemas/parse";
import type { FormValues } from "./simulation-form-model";

export type SimulationInputsProps = {
  kind: ProductKind;
  values: FormValues;
  fieldErrors: FieldErrors;
  onChange: (name: string, value: string) => void;
  disabled: boolean;
};

export type FieldProps = SimulationInputsProps & { name: string; label: string; unit?: string; hint?: string; required?: boolean };

/** Number input bound to one shared simulation field; ids are prefixed by kind since every tab stays mounted. */
export function InputField({ kind, values, fieldErrors, onChange, disabled, name, label, unit, hint, required = true }: FieldProps) {
  const handleChange = (value: string) => onChange(name, value);

  return (
    <NumberField
      id={`${kind}-${name}`}
      name={name}
      label={label}
      unit={unit}
      hint={hint}
      required={required}
      value={values[name] ?? ""}
      onChange={handleChange}
      error={fieldErrors[name]}
      disabled={disabled}
    />
  );
}

export type ChoiceProps = SimulationInputsProps & { name: string; label: string; options: { value: string; label: string }[]; hint?: string };

export function ChoiceField({ kind, values, fieldErrors, onChange, disabled, name, label, options, hint }: ChoiceProps) {
  const handleChange = (value: string) => onChange(name, value);

  return (
    <SelectField
      id={`${kind}-${name}`}
      name={name}
      label={label}
      value={values[name] ?? ""}
      onChange={handleChange}
      options={options}
      hint={hint}
      error={fieldErrors[name]}
      disabled={disabled}
    />
  );
}

export const fieldGridClassName = "grid gap-4 sm:grid-cols-2";
