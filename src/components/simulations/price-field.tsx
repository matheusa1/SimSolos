"use client";

import { NumberField } from "@/components/shared/number-field";
import { ptBR } from "@/i18n/pt-BR";
import type { ProductKind } from "@/reference-data";
import type { FieldErrors } from "@/server/schemas/parse";
import { PRICE_FIELD, productErrorPath, type ProductEntry, type ProductOption } from "./simulation-form-model";

const texts = ptBR.simulations;

type PriceFieldProps = {
  kind: ProductKind;
  option: ProductOption;
  entry: ProductEntry;
  fieldErrors: FieldErrors;
  submittedIds: string[];
  disabled: boolean;
  onParamChange: (id: string, name: string, value: string) => void;
};

/** Optional price per tonne, used only to compare cost x benefit. */
export function PriceField({ kind, option, entry, fieldErrors, submittedIds, disabled, onParamChange }: PriceFieldProps) {
  const handleChange = (value: string) => onParamChange(option.id, PRICE_FIELD, value);

  return (
    <div className="col-span-2 sm:col-span-1">
      <NumberField
        id={`${kind}-${option.id}-${PRICE_FIELD}`}
        name={`${option.id}.${PRICE_FIELD}`}
        label={texts.productParams.pricePerTon}
        hint={texts.products.priceHint}
        value={entry.params[PRICE_FIELD] ?? ""}
        onChange={handleChange}
        error={fieldErrors[productErrorPath(submittedIds, option.id, PRICE_FIELD)]}
        disabled={disabled}
      />
    </div>
  );
}
