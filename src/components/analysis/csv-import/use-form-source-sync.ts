"use client";

import { useEffect } from "react";
import { liveSourceSample, type SamplesScreen } from "./model/samples-actions";
import type { SampleLoaderDeps } from "./use-sample-loader";

/** Keeps the position the next interpretation sends in step with what is typed (CA12). */
export function useFormSourceSync(screen: SamplesScreen, updateSource: SampleLoaderDeps["updateSource"]): void {
  useEffect(() => {
    const sample = liveSourceSample(screen);
    if (sample) updateSource({ type: "sampleLoaded", sample });
  });
}
