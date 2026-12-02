"use client";

import { useEffect, type RefObject } from "react";

/** Moves focus to the element as soon as it shows up, so what it says is read out. */
export function useFocusOnMount(ref: RefObject<HTMLElement | null>) {
  useEffect(() => ref.current?.focus(), [ref]);
}
