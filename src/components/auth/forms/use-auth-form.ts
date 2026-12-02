"use client";

import { useRef, useState, type FormEvent } from "react";
import type { FieldErrors } from "../model/validation";
import { useErrorFocus } from "./use-error-focus";

type Outcome<Field extends string> = { status: string; fieldErrors?: FieldErrors<Field> };

/** Runs one submission at a time and keeps its outcome; the previous one is cleared first. */
function useSubmission<Result>(send: () => Promise<Result>) {
  const [outcome, setOutcome] = useState<Result>();
  const [isPending, setPending] = useState(false);
  const inFlight = useRef(false);
  const run = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setOutcome(undefined);
    const result = await send();
    inFlight.current = false;
    setOutcome(result);
    setPending(false);
  };
  return { outcome, isPending, run };
}

/** State of an account form. The submit function (from `model/`) validates and talks to the server. */
export function useAuthForm<Values extends Record<keyof Values, string>, Result extends Outcome<string>>(
  initialValues: Values,
  submit: (values: Values) => Promise<Result>,
) {
  const [values, setValues] = useState(initialValues);
  const { outcome, isPending, run } = useSubmission(() => submit(values));
  const { trackSubmitted, errorAnnouncement } = useErrorFocus(outcome);
  const fieldErrors: FieldErrors<keyof Values & string> = outcome?.fieldErrors ?? {};
  const setValue = (field: keyof Values, value: string) => setValues((current) => ({ ...current, [field]: value }));
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    trackSubmitted(event.currentTarget);
    void run();
  };
  return { values, setValue, outcome, isPending, fieldErrors, errorAnnouncement, handleSubmit };
}
