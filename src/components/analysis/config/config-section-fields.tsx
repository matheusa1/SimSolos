"use client";

import { NumberField } from "@/components/shared/number-field";
import { SelectField } from "@/components/shared/select-field";
import { ptBR } from "@/i18n/pt-BR";
import type { FieldErrors } from "@/server/schemas/parse";
import { errorsAt } from "../analysis-errors-model";
import {
  PRODUCT_ID_FIELD,
  configErrorPath,
  configParamSpecs,
  productOptions,
  type ConfigSection,
  type SectionValues,
} from "../correction-config-model";

const texts = ptBR.analysis.config;

type ConfigSectionFieldsProps = {
  section: ConfigSection;
  values: SectionValues;
  fieldErrors: FieldErrors;
  onProductChange: (section: ConfigSection, productId: string) => void;
  onParamChange: (section: ConfigSection, name: string, value: string) => void;
};

/** One product group of the settings: catalog product plus its editable parameters. */
export function ConfigSectionFields({ section, values, fieldErrors, onProductChange, onParamChange }: ConfigSectionFieldsProps) {
  const handleProductChange = (productId: string) => onProductChange(section, productId);

  return (
    <fieldset className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <legend className="px-1 text-sm font-medium">{texts.sections[section]}</legend>
      <SelectField
        id={`config-${section}-${PRODUCT_ID_FIELD}`}
        name={`${section}.${PRODUCT_ID_FIELD}`}
        label={texts.product}
        options={productOptions(section)}
        value={values[PRODUCT_ID_FIELD] ?? ""}
        error={errorsAt(fieldErrors, configErrorPath(section, PRODUCT_ID_FIELD))}
        onChange={handleProductChange}
        required
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {configParamSpecs(section).map((spec) => (
          <NumberField
            key={spec.name}
            id={`config-${section}-${spec.name}`}
            name={`${section}.${spec.name}`}
            label={spec.label}
            unit={spec.unit}
            hint={spec.hint}
            required={spec.required}
            value={values[spec.name] ?? ""}
            error={errorsAt(fieldErrors, configErrorPath(section, spec.name))}
            onChange={(value) => onParamChange(section, spec.name, value)}
          />
        ))}
      </div>
    </fieldset>
  );
}
