"use client";

import { NumberField } from "@/components/shared/number-field";
import type { ProductKind } from "@/reference-data";
import type { FieldErrors } from "@/server/schemas/parse";
import { productErrorPath, productParamFields, type ProductEntry, type ProductOption } from "./simulation-form-model";

type RequiredParamFieldsProps = {
  kind: ProductKind;
  option: ProductOption;
  entry: ProductEntry;
  fieldErrors: FieldErrors;
  submittedIds: string[];
  disabled: boolean;
  onParamChange: (id: string, name: string, value: string) => void;
};

/** Required numeric parameters of a selected product. */
export function RequiredParamFields({ kind, option, entry, fieldErrors, submittedIds, disabled, onParamChange }: RequiredParamFieldsProps) {
  return (
    <>
      {productParamFields(kind).map((field) => (
        <NumberField
          key={field.name}
          id={`${kind}-${option.id}-${field.name}`}
          name={`${option.id}.${field.name}`}
          label={field.label}
          unit={field.unit}
          value={entry.params[field.name] ?? ""}
          onChange={(value) => onParamChange(option.id, field.name, value)}
          error={fieldErrors[productErrorPath(submittedIds, option.id, field.name)]}
          required
          disabled={disabled}
        />
      ))}
    </>
  );
}
