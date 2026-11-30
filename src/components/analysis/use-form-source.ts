"use client";

import { useRef } from "react";
import { MANUAL_SOURCE, sampleLabelOf, sourceAfter, type FormSource, type FormSourceEvent } from "./csv-import/model/sample-label";

/** Source of the data on the form, kept in a ref: it is read on submit, never rendered. */
export function useFormSource() {
  const source = useRef<FormSource>(MANUAL_SOURCE);
  return {
    updateSource: (event: FormSourceEvent) => {
      source.current = sourceAfter(source.current, event);
    },
    currentLabel: () => sampleLabelOf(source.current),
  };
}
