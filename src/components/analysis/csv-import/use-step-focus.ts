"use client";

import { useEffect, useRef } from "react";
import type { WizardStep } from "./model/wizard-state";

/** Moves focus to the step heading whenever the step changes (the focused button was unmounted). */
export function useStepFocus(step: WizardStep) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);
  return headingRef;
}
