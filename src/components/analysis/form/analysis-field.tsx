"use client";

import { NumberField } from "@/components/shared/number-field";
import { SelectField } from "@/components/shared/select-field";
import type { AnalysisFieldSpec } from "../analysis-form-model";

export type AnalysisFieldProps = {
  /** Distinguishes the same field rendered in the form and in the settings modal. */
  idPrefix: string;
  spec: AnalysisFieldSpec;
  value: string;
  error?: string[];
  disabled?: boolean;
  calculated?: boolean;
  onChange: (value: string) => void;
};

/** One report field described by its spec: a decimal input or a select. */
export function AnalysisField(props: AnalysisFieldProps) {
  const { spec } = props;
  if (spec.kind === "select") {
    return (
      <SelectField
        id={`${props.idPrefix}-${spec.name}`}
        name={spec.name}
        label={spec.label}
        hint={spec.hint}
        required={spec.required}
        options={spec.options}
        value={props.value}
        error={props.error}
        disabled={props.disabled}
        onChange={props.onChange}
      />
    );
  }

  return (
    <NumberField
      id={`${props.idPrefix}-${spec.name}`}
      name={spec.name}
      label={spec.label}
      unit={spec.unit}
      hint={spec.hint}
      required={spec.required}
      value={props.value}
      error={props.error}
      disabled={props.disabled}
      calculated={props.calculated}
      onChange={props.onChange}
    />
  );
}
