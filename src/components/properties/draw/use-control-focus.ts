"use client";

import { useEffect, useRef } from "react";
import type { DrawControlsState } from "../model/draw-controls-state";
import { focusTargetAfter, type DrawControl } from "../model/draw-focus";

type ButtonRefs = Partial<Record<DrawControl, HTMLButtonElement | null>>;

/**
 * Keeps keyboard focus inside the controls: when the used button becomes
 * disabled, focus moves to the control chosen by `focusTargetAfter` (CA18).
 */
export function useControlFocus(controls: DrawControlsState) {
  const buttons = useRef<ButtonRefs>({});
  const used = useRef<DrawControl | null>(null);

  useEffect(() => {
    const control = used.current;
    if (!control) return;
    used.current = null;
    const target = focusTargetAfter(control, controls);
    if (target) buttons.current[target]?.focus();
  }, [controls]);

  return {
    register: (control: DrawControl) => (element: HTMLButtonElement | null) => {
      buttons.current[control] = element;
    },
    markUsed: (control: DrawControl) => {
      used.current = control;
    },
  };
}
