"use client";

import { useRef, useState } from "react";
import { ptBR } from "@/i18n/pt-BR";
import { createSamplesState, discardSamples, type SamplesState } from "./model/samples-state";
import type { Sample } from "./model/sample-types";
import { useSampleLoader, type SampleLoaderDeps } from "./use-sample-loader";

/** The sampling itself (memory only): apply a new one or discard it, returning focus to the import button. */
export function useSamplingState(deps: SampleLoaderDeps) {
  const [state, setState] = useState<SamplesState | null>(null);
  const [notice, setNotice] = useState("");
  const importButtonRef = useRef<HTMLButtonElement>(null);
  const load = useSampleLoader(deps);

  const apply = (samples: Sample[]) => {
    const next = createSamplesState(samples);
    setState(next);
    if (next) load(next);
  };
  const discard = () => {
    setState(discardSamples());
    setNotice(ptBR.csvImport.samples.discarded);
    importButtonRef.current?.focus();
  };

  return { state, setState, notice, importButtonRef, load, apply, discard };
}
