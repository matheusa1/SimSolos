"use client";

import { useRef, useState } from "react";
import { renameToggleStep } from "../model/rename-toggle";

/** Opens the rename form under the item; closing it gives focus back to its button. */
export function useRenameToggle() {
  const [isOpen, setOpen] = useState(false);
  const [isPending, setPending] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };
  const toggle = () => {
    const step = renameToggleStep(isOpen, isPending);
    if (step === "open") setOpen(true);
    if (step === "close") close();
  };
  return { isOpen, isPending, setPending, buttonRef, toggle, close };
}
