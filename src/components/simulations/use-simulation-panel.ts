"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { ProductKind } from "@/reference-data";
import type { FieldErrors } from "@/server/schemas/parse";
import {
  applyFieldChange,
  buildPayload,
  initialFormValues,
  initialProductsState,
  restoreProductDefaults,
  toggleProduct,
  updateProductParam,
  type FormValues,
  type ProductsState,
} from "./simulation-form-model";
import type { SimulationResultModel } from "./simulation-results-model";
import { simulationRunners, type SimulationRunResponse } from "./simulation-runners";

const NO_ERRORS: FieldErrors = {};

type Outcome = {
  fieldErrors: FieldErrors;
  /** Product ids in the order they were submitted, to map "products.<index>.<field>" errors. */
  submittedIds: string[];
  model: SimulationResultModel | null;
};

const INITIAL_OUTCOME: Outcome = { fieldErrors: NO_ERRORS, submittedIds: [], model: null };

/** Independent state of one simulation tab: inputs, products, last result and errors. */
export function useSimulationPanel(kind: ProductKind) {
  const [values, setValues] = useState<FormValues>(() => initialFormValues(kind));
  const [productsState, setProductsState] = useState<ProductsState>(() => initialProductsState(kind));
  const [outcome, setOutcome] = useState<Outcome>(INITIAL_OUTCOME);
  const [isPending, startTransition] = useTransition();

  const setField = (name: string, value: string) => setValues((current) => applyFieldChange(kind, current, name, value));
  const setProductChecked = (id: string, checked: boolean) =>
    setProductsState((current) => toggleProduct(kind, current, id, checked));
  const setProductParam = (id: string, name: string, value: string) =>
    setProductsState((current) => updateProductParam(current, id, name, value));
  const restoreProduct = (id: string) => setProductsState((current) => restoreProductDefaults(kind, current, id));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { productIds, raw } = buildPayload(kind, values, productsState);
    startTransition(async () => {
      const response = await simulationRunners[kind](raw);
      startTransition(() => setOutcome(outcomeOf(response, productIds)));
    });
  };

  return {
    values,
    productsState,
    fieldErrors: outcome.fieldErrors,
    submittedIds: outcome.submittedIds,
    model: outcome.model,
    isPending,
    setField,
    setProductChecked,
    setProductParam,
    restoreProduct,
    submit,
  };
}

/** A failed submission clears the previous result so it is never shown next to inputs it does not match. */
function outcomeOf(response: SimulationRunResponse, submittedIds: string[]): Outcome {
  if (!response.ok) return { fieldErrors: response.fieldErrors, submittedIds, model: null };
  return { fieldErrors: NO_ERRORS, submittedIds, model: response.model };
}
