"use client";

import { useRef, type Dispatch, type SetStateAction } from "react";
import { flushSync } from "react-dom";
import type { LinkState } from "./model/property-link";
import { focusAfter, type LinkAction } from "./model/property-link-feedback";

/** The control that fired the action may be gone after the update, so focus moves explicitly. */
export function useLinkFocus(setState: Dispatch<SetStateAction<LinkState>>) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const run = (action: LinkAction, update: (current: LinkState) => LinkState) => {
    flushSync(() => setState(update));
    const refs = { heading: headingRef, trigger: triggerRef };
    refs[focusAfter(action)].current?.focus();
  };
  return { run, headingRef, triggerRef };
}
