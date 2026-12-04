"use client";

import { SelectField } from "@/components/shared/select-field";
import { ptBR } from "@/i18n/pt-BR";
import { elementDisplayName } from "./model/legend-items";

type ElementSelectorProps = { elements: string[]; element: string; onChange: (element: string) => void };

/** Labelled selector of the element whose surface is shown. */
export function ElementSelector({ elements, element, onChange }: ElementSelectorProps) {
  const options = elements.map((value) => ({ value, label: elementDisplayName(value) }));
  return <SelectField id="interpolation-element" label={ptBR.interpolation.elementLabel} value={element} onChange={onChange} options={options} />;
}
