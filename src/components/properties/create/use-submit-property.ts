"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { DrawState } from "@/components/properties/model/draw-state";
import { createPropertyAction } from "@/server/properties/actions";
import { focusField } from "./field-ids";
import { planAfterOutcome, type AfterOutcome } from "./model/after-outcome";
import type { Destination } from "./model/destination";
import type { FormValues } from "./model/form-values";
import { submitProperty, type SubmitOutcome } from "./model/submit-outcome";

type Setter = Dispatch<SetStateAction<SubmitOutcome | undefined>>;

type Effects = { navigate: (href: string) => void; onCreated?: (id: string) => void };

function performPlan(plan: AfterOutcome, { navigate, onCreated }: Effects) {
  if (plan.focus) focusField(plan.focus);
  if (plan.navigateTo) navigate(plan.navigateTo);
  if (plan.createdId) onCreated?.(plan.createdId);
}

/** Runs one submission at a time; `model/` decides what follows and this only performs it. */
export function useSubmitProperty(destination: Destination, setOutcome: Setter, onCreated?: (id: string) => void) {
  const router = useRouter();
  const [isPending, setPending] = useState(false);
  const locked = useRef(false); // synchronous: state alone could let two quick submits both pass
  const submit = async (values: FormValues, draw: DrawState) => {
    if (locked.current) return;
    locked.current = true;
    setPending(true);
    setOutcome(undefined);
    const outcome = await submitProperty(values, draw, createPropertyAction);
    setOutcome(outcome);
    const plan = planAfterOutcome(outcome, destination);
    // If navigating or the host fails the form stays locked on purpose: the property is already saved.
    performPlan(plan, { navigate: (href) => router.push(href), onCreated });
    if (!plan.release) return;
    locked.current = false;
    setPending(false);
  };
  return { isPending, submit };
}
