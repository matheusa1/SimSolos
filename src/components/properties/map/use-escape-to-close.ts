"use client";

import { useEffect, useEffectEvent } from "react";

/** Esc closes the popup, unless a dialog is open or a field is using the key. */
export function useEscapeToClose(onClose: () => void) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.target instanceof HTMLInputElement) return;
    if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
    onClose();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handle(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);
}
