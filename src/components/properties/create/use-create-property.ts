"use client";

import { useState, type FormEvent } from "react";
import { EMPTY_DRAW, type DrawState } from "@/components/properties/model/draw-state";
import { clearFieldError } from "./model/clear-error";
import { postCreateDestination, type Origin } from "./model/destination";
import { EMPTY_VALUES, type FormValues } from "./model/form-values";
import type { SubmitOutcome } from "./model/submit-outcome";
import { useSubmitProperty } from "./use-submit-property";

/** Form state; rules live in `model/`. Texts and drawing survive any refusal (CA17). */
export function useCreatePropertyForm(origin: Origin | undefined, onCreated?: (id: string) => void) {
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [draw, setDraw] = useState<DrawState>(EMPTY_DRAW);
  const [outcome, setOutcome] = useState<SubmitOutcome>();
  const destination = postCreateDestination(origin, onCreated !== undefined);
  const { isPending, submit } = useSubmitProperty(destination, setOutcome, onCreated);
  const setValue = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setOutcome((current) => clearFieldError(current, field));
  };
  const changeDraw = (next: DrawState) => {
    setDraw(next);
    setOutcome((current) => clearFieldError(current, "polygon"));
  };
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit(values, draw);
  };
  return { values, setValue, draw, changeDraw, outcome, isPending, destination, handleSubmit };
}

export type CreatePropertyForm = ReturnType<typeof useCreatePropertyForm>;
