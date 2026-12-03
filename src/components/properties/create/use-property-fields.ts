"use client";

import { useState } from "react";
import { EMPTY_DRAW, type DrawState } from "@/components/properties/model/draw-state";
import { clearFieldError } from "./model/clear-error";
import { EMPTY_VALUES, type FormValues } from "./model/form-values";
import type { SubmitOutcome } from "./model/submit-outcome";

/** Texts, drawing and last outcome; editing a field clears its error. */
export function usePropertyFields() {
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [draw, setDraw] = useState<DrawState>(EMPTY_DRAW);
  const [outcome, setOutcome] = useState<SubmitOutcome>();
  const setValue = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setOutcome((current) => clearFieldError(current, field));
  };
  const changeDraw = (next: DrawState) => {
    setDraw(next);
    setOutcome((current) => clearFieldError(current, "polygon"));
  };
  return { values, setValue, draw, changeDraw, outcome, setOutcome };
}
