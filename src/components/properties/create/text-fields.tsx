"use client";

import { ptBR } from "@/i18n/pt-BR";
import type { FieldMessages } from "./model/error-messages";
import type { FormValues } from "./model/form-values";
import { FIELD_IDS } from "./field-ids";
import { PropertyField } from "./property-field";

const { fields } = ptBR.properties.form;

type TextFieldsProps = {
  values: FormValues;
  messages: FieldMessages;
  disabled: boolean;
  onChange: (field: keyof FormValues, value: string) => void;
};

/** Name (required), municipality and notes (optional). */
export function TextFields({ values, messages, disabled, onChange }: TextFieldsProps) {
  const common = { disabled };
  return (
    <>
      <PropertyField {...common} {...fields.name} id={FIELD_IDS.name} required value={values.name} error={messages.name} onValueChange={(v) => onChange("name", v)} />
      <PropertyField {...common} {...fields.municipality} id={FIELD_IDS.municipality} value={values.municipality} error={messages.municipality} onValueChange={(v) => onChange("municipality", v)} />
      <PropertyField {...common} {...fields.notes} id={FIELD_IDS.notes} multiline value={values.notes} error={messages.notes} onValueChange={(v) => onChange("notes", v)} />
    </>
  );
}
