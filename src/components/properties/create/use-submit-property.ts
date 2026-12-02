"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { DrawState } from "@/components/properties/model/draw-state";
import { createPropertyAction } from "@/server/properties/actions";
import { focusField } from "./field-ids";
import { planAfterOutcome } from "./model/after-outcome";
import type { Destination } from "./model/destination";
import type { FormValues } from "./model/form-values";
import { submitProperty, type SubmitOutcome } from "./model/submit-outcome";

type Setter = Dispatch<SetStateAction<SubmitOutcome | undefined>>;

/** Runs one submission at a time; `model/` decides what follows and this only performs it. */
export function useSubmitProperty(destination: Destination, setOutcome: Setter) {
  const router = useRouter();
  const [isPending, setPending] = useState(false);
  // Synchronous lock: state alone could let two quick submits both pass.
  const locked = useRef(false);
  const submit = async (values: FormValues, draw: DrawState) => {
    if (locked.current) return;
    locked.current = true;
    setPending(true);
    setOutcome(undefined);
    const outcome = await submitProperty(values, draw, createPropertyAction);
    setOutcome(outcome);
    const plan = planAfterOutcome(outcome, destination);
    if (plan.focus) focusField(plan.focus);
    // If router.push fails the form stays locked on purpose: the property is already saved.
    if (plan.navigateTo) router.push(plan.navigateTo);
    if (!plan.release) return;
    locked.current = false;
    setPending(false);
  };
  return { isPending, submit };
}
