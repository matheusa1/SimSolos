"use client";

import type { FormEvent } from "react";
import { postCreateDestination, type Origin } from "./model/destination";
import { usePropertyFields } from "./use-property-fields";
import { useReportPending } from "./use-report-pending";
import { useSubmitProperty } from "./use-submit-property";

/** Form state; rules live in `model/`. Texts and drawing survive any refusal (CA17). */
export function useCreatePropertyForm(origin: Origin | undefined, onCreated?: (id: string) => void, onPendingChange?: (isPending: boolean) => void) {
  const { setOutcome, ...fields } = usePropertyFields();
  const destination = postCreateDestination(origin, onCreated !== undefined);
  const { isPending, submit } = useSubmitProperty(destination, setOutcome, onCreated);
  useReportPending(isPending, onPendingChange);
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit(fields.values, fields.draw);
  };
  return { ...fields, isPending, destination, handleSubmit };
}

export type CreatePropertyForm = ReturnType<typeof useCreatePropertyForm>;
