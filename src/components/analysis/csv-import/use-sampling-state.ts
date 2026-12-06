"use client";

import { useRef, useState } from "react";
import { ptBR } from "@/i18n/pt-BR";
import { linkChangeEffects } from "./model/plot-positioning";
import { createSamplesState, discardSamples, type SamplesState } from "./model/samples-state";
import type { LinkedProperty } from "./model/property-link";
import type { Sample } from "./model/sample-types";
import type { SampleLoaderDeps } from "./use-sample-loader";
import { useFormAttachment } from "./use-form-attachment";
import { useSamplingLink } from "./use-sampling-link";

/**
 * The sampling itself (memory only): apply a new one or discard it, returning focus to the import button.
 * The average mode flag and the linked property live here because a new or discarded sampling
 * always resets them: a new sampling never inherits the previous link.
 */
export function useSamplingState(deps: SampleLoaderDeps & { updateLink: (linked: LinkedProperty | null) => void }) {
  const [state, setState] = useState<SamplesState | null>(null);
  const [notice, setNotice] = useState("");
  /** Changes with every sampling applied, so a draft typed for one never reaches another. */
  const [samplingKey, setSamplingKey] = useState(0);
  const [averageMode, setAverageMode] = useState(false);
  const { linkedProperty, changeLink: setLink, resetLink } = useSamplingLink(deps.updateLink);
  const importButtonRef = useRef<HTMLButtonElement>(null);
  const { formDetached, setFormDetached, load } = useFormAttachment(deps);

  // Plot positions belong to one property: choosing another or removing it clears them and reloads the form source (CA08).
  const changeLink = (linked: LinkedProperty | null) => {
    const effects = linkChangeEffects(state, linkedProperty, linked, averageMode || formDetached);
    setState(effects.state);
    if (effects.source) deps.updateSource(effects.source);
    setLink(linked);
    return effects.state;
  };

  const apply = (samples: Sample[], linked: LinkedProperty | null) => {
    const next = createSamplesState(samples);
    setState(next);
    setSamplingKey((key) => key + 1);
    resetLink({ type: "applied", state: next, linked });
    setAverageMode(false);
    setNotice("");
    if (next) load(next);
    return next;
  };
  const discard = (message: string = ptBR.csvImport.samples.discarded) => {
    setState(discardSamples());
    resetLink({ type: "discarded" });
    deps.updateSource({ type: "samplingDiscarded" });
    setAverageMode(false);
    setNotice(message);
    importButtonRef.current?.focus();
  };

  return { samplingKey, formDetached, setFormDetached, state, setState, linkedProperty, changeLink, notice, setNotice, averageMode, setAverageMode, importButtonRef, load, apply, discard };
}
