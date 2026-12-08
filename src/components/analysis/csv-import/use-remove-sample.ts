"use client";

import { useRef, useState, type RefObject } from "react";
import type { SampleOption } from "./model/samples-panel-model";

type Options = { onRemove: (id: string) => void; fallbackRef: RefObject<HTMLButtonElement | null> };

/** The sample waiting for confirmation; cancelling changes nothing (CA06). */
export function useRemoveSample({ onRemove, fallbackRef }: Options) {
  const [target, setTarget] = useState<SampleOption | null>(null);
  const [open, setOpen] = useState(false);
  const removed = useRef(false);
  const ask = (sample: SampleOption) => {
    removed.current = false;
    setTarget(sample);
    setOpen(true);
  };
  const confirm = () => {
    removed.current = true;
    if (target) onRemove(target.value);
    setOpen(false);
  };
  // The trigger may be gone after removing; cancelling returns to it as usual.
  const finalFocus = () => (removed.current ? fallbackRef.current : true);
  return { dialog: { name: target?.name ?? "", open, setOpen, ask, confirm }, finalFocus };
}
