"use client";

import { useState } from "react";
import type { SamplesState } from "./model/samples-state";
import { useSampleLoader, type SampleLoaderDeps } from "./use-sample-loader";

/** Whether the form still shows a sample: clearing it detaches it until a sample is loaded again. */
export function useFormAttachment(deps: SampleLoaderDeps) {
  const [formDetached, setFormDetached] = useState(false);
  const loader = useSampleLoader(deps);
  const load = (next: SamplesState) => {
    setFormDetached(false);
    loader(next);
  };
  return { formDetached, setFormDetached, load };
}
