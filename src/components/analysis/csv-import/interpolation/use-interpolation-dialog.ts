"use client";

import { useMemo, useState } from "react";
import { idwInterpolator } from "@/interpolation/idw-interpolator";
import { ringGeoJson } from "../plot/model/plot-map-geo";
import { openSession } from "../plot/model/plot-session";
import { usePropertyRing } from "../plot/use-property-ring";
import { availableElements, resolveElement } from "./model/elements";
import { computeInterpolation } from "./model/interpolation-state";
import type { InterpolationTarget } from "./model/interpolation-target";
import { toSamplePoints } from "./model/sample-points";
import { warningMessage } from "./model/warning-message";

/**
 * Thin glue: loads the property ring, keeps the chosen element and computes the surface. The only
 * place that names the algorithm (`idwInterpolator`), so it can be swapped. Mount it only while open.
 */
export function useInterpolationDialog({ state, positioned, linked }: InterpolationTarget) {
  const [session, setSession] = useState(() => openSession(state));
  const [chosen, setChosen] = useState<string | null>(null);
  const retry = usePropertyRing(linked.id, setSession);
  const elements = useMemo(() => availableElements(toSamplePoints(positioned)), [positioned]);
  const element = resolveElement(chosen, elements);
  const { geometry, ring } = session;
  const interpolation = useMemo(() => {
    if (geometry !== "ok" || element === null) return null;
    return computeInterpolation(idwInterpolator, ringGeoJson(ring), positioned, element);
  }, [geometry, ring, positioned, element]);
  const warning = interpolation && element ? warningMessage(interpolation, element) : null;
  return { geometry, ring, retry, elements, element, choose: setChosen, interpolation, warning };
}

export type InterpolationApi = ReturnType<typeof useInterpolationDialog>;
