"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { planErrorFocus } from "../model/error-focus";
import type { FieldErrors } from "../model/validation";

type Submitted = { fieldErrors?: FieldErrors<string> } | undefined;

function currentMessage(announced: { outcome: Submitted; message: string }, outcome: Submitted): string {
  if (announced.outcome !== outcome) return "";
  return announced.message;
}

/**
 * After a submission, the first field marked invalid (in document order) receives focus, or has its
 * error announced if it already had it. The announcement belongs to one outcome, so it clears as
 * soon as the next submission starts.
 */
export function useErrorFocus(outcome: Submitted) {
  const submitted = useRef<HTMLFormElement>(null);
  const [announced, setAnnounced] = useState({ outcome, message: "" });
  const showError = useCallback(() => {
    const field = submitted.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]');
    if (!field) return;
    const plan = planErrorFocus(document.activeElement === field, field.name, outcome?.fieldErrors ?? {});
    if (plan.action === "focus") return field.focus();
    setAnnounced({ outcome, message: plan.message });
  }, [outcome]);
  useEffect(() => showError(), [showError]);
  const trackSubmitted = useCallback((form: HTMLFormElement) => {
    submitted.current = form;
  }, []);
  return { trackSubmitted, errorAnnouncement: currentMessage(announced, outcome) };
}
