"use client";

import { useRef } from "react";
import type { LinkedProperty } from "./csv-import/model/property-link";
import { sampleLabelOf, sourceAfter, type FormSource, type FormSourceEvent } from "./csv-import/model/sample-label";

/** Source of the data on the form and the sampling link, kept in refs: they are read on submit, never rendered. */
export function useFormSource(initial: FormSource) {
  const source = useRef<FormSource>(initial);
  const link = useRef<LinkedProperty | null>(null);
  return {
    updateLink: (linked: LinkedProperty | null) => {
      link.current = linked;
    },
    currentLink: () => link.current,
    currentSource: () => source.current,
    updateSource: (event: FormSourceEvent) => {
      source.current = sourceAfter(source.current, event);
    },
    currentLabel: () => sampleLabelOf(source.current),
  };
}
