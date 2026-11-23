"use client";

import { SelectField } from "@/components/shared/select-field";
import { ptBR } from "@/i18n/pt-BR";
import type { SampleOption } from "./model/samples-panel-model";

type SampleSelectProps = {
  options: SampleOption[];
  value: string;
  onChange: (id: string) => void;
};

/** Every sample by name, with its pending/error status in the label. */
export function SampleSelect({ options, value, onChange }: SampleSelectProps) {
  return (
    <SelectField
      id="samples-select"
      label={ptBR.csvImport.samples.selectLabel}
      options={options}
      value={value}
      onChange={onChange}
    />
  );
}
