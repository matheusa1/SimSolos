"use client";

import { useRef } from "react";
import { sampleLabelOf, sourceAfter, type FormSource, type FormSourceEvent } from "./csv-import/model/sample-label";

/** Source of the data on the form, kept in a ref: it is read on submit, never rendered. */
export function useFormSource(initial: FormSource) {
  const source = useRef<FormSource>(initial);
  return {
    updateSource: (event: FormSourceEvent) => {
      source.current = sourceAfter(source.current, event);
    },
    currentLabel: () => sampleLabelOf(source.current),
  };
}
