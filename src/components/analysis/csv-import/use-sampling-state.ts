"use client";

import { useRef, useState } from "react";
import { ptBR } from "@/i18n/pt-BR";
import { createSamplesState, discardSamples, type SamplesState } from "./model/samples-state";
import type { LinkedProperty } from "./model/property-link";
import { linkForSampling } from "./model/sampling-link";
import type { Sample } from "./model/sample-types";
import { useSampleLoader, type SampleLoaderDeps } from "./use-sample-loader";

/**
 * The sampling itself (memory only): apply a new one or discard it, returning focus to the import button.
 * The average mode flag and the linked property live here because a new or discarded sampling
 * always resets them: a new sampling never inherits the previous link.
 */
export function useSamplingState(deps: SampleLoaderDeps) {
  const [state, setState] = useState<SamplesState | null>(null);
  const [notice, setNotice] = useState("");
  const [averageMode, setAverageMode] = useState(false);
  const [linkedProperty, setLinkedProperty] = useState<LinkedProperty | null>(null);
  const importButtonRef = useRef<HTMLButtonElement>(null);
  const load = useSampleLoader(deps);

  const apply = (samples: Sample[], linked: LinkedProperty | null) => {
    const next = createSamplesState(samples);
    setState(next);
    setLinkedProperty(linkForSampling(next, linked));
    setAverageMode(false);
    setNotice("");
    if (next) load(next);
  };
  const discard = () => {
    setState(discardSamples());
    setLinkedProperty(null);
    deps.updateSource({ type: "samplingDiscarded" });
    setAverageMode(false);
    setNotice(ptBR.csvImport.samples.discarded);
    importButtonRef.current?.focus();
  };

  return { state, setState, linkedProperty, setLinkedProperty, notice, setNotice, averageMode, setAverageMode, importButtonRef, load, apply, discard };
}
