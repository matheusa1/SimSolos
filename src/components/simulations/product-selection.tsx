"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { ProductKind } from "@/reference-data";
import type { FieldErrors } from "@/server/schemas/parse";
import {
  canToggleProduct,
  productOptions,
  productsHint,
  type ProductEntry,
  type ProductOption,
  type ProductsState,
} from "./simulation-form-model";
import { PriceField } from "./price-field";
import { RequiredParamFields } from "./product-param-fields";

const texts = ptBR.simulations.products;

export type ProductSelectionProps = {
  kind: ProductKind;
  productsState: ProductsState;
  fieldErrors: FieldErrors;
  submittedIds: string[];
  disabled: boolean;
  onToggle: (id: string, checked: boolean) => void;
  onParamChange: (id: string, name: string, value: string) => void;
  onRestore: (id: string) => void;
};

export function ProductSelection(props: ProductSelectionProps) {
  const hintId = `${props.kind}-products-hint`;

  return (
    <fieldset aria-describedby={hintId} className="flex flex-col gap-3">
      <legend className="text-sm font-medium">{texts.legend}</legend>
      <p id={hintId} className="text-xs text-muted-foreground">
        {productsHint()}
      </p>
      <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
        {productOptions(props.kind).map((option) => (
          <ProductItem key={option.id} {...props} option={option} />
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">{texts.editNote}</p>
    </fieldset>
  );
}

type ProductItemProps = ProductSelectionProps & { option: ProductOption };

function ProductItem(props: ProductItemProps) {
  const { kind, option, productsState, disabled, onToggle } = props;
  const entry = productsState[option.id];
  const checkboxId = `${kind}-product-${option.id}`;
  const locked = disabled || !canToggleProduct(kind, productsState, option.id);
  const handleCheckedChange = (checked: boolean) => onToggle(option.id, checked);

  return (
    <li className="flex flex-col gap-3 p-3">
      <Label htmlFor={checkboxId} className="min-h-11 cursor-pointer md:min-h-8">
        <Checkbox
          id={checkboxId}
          checked={entry?.checked ?? false}
          onCheckedChange={handleCheckedChange}
          disabled={locked}
        />
        <span>{option.label}</span>
      </Label>
      <ProductParams {...props} entry={entry} />
    </li>
  );
}

type ProductParamsProps = ProductItemProps & { entry: ProductEntry | undefined };

/** Editable parameters, shown only while the product is selected. */
function ProductParams(props: ProductParamsProps) {
  const { option, entry, disabled, onRestore } = props;
  if (!entry?.checked) return null;
  const { kind, fieldErrors, submittedIds, onParamChange } = props;
  const fieldProps = { kind, option, entry, fieldErrors, submittedIds, disabled, onParamChange };
  const groupLabel = fillTemplate(texts.paramsLabel, { product: option.label });
  const restoreLabel = fillTemplate(texts.restoreDefaultsLabel, { product: option.label });
  const handleRestore = () => onRestore(option.id);

  return (
    <div role="group" aria-label={groupLabel} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        <RequiredParamFields {...fieldProps} />
        <PriceField {...fieldProps} />
      </div>
      <Button type="button" variant="outline" size="sm" onClick={handleRestore} disabled={disabled} aria-label={restoreLabel} className="h-10 self-start sm:self-auto md:h-7">
        <RotateCcw aria-hidden="true" />
        {texts.restoreDefaults}
      </Button>
    </div>
  );
}
