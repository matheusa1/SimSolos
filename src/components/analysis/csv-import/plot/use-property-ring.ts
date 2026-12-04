"use client";

import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { finishLoad, startLoad, type PlotSession } from "./model/plot-session";
import { loadPropertyRing } from "./model/plot-ring";
import { loadPropertyGeometry } from "./plot-geometry-source";

/** Loads the ring of a property into the session; a newer load or unmount ignores a late answer. Returns `retry`. */
export function usePropertyRing(propertyId: string, setSession: Dispatch<SetStateAction<PlotSession>>) {
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setSession(startLoad);
    void loadPropertyRing(propertyId, loadPropertyGeometry).then((result) => {
      if (current) setSession((session) => finishLoad(session, result));
    });
    return () => {
      current = false;
    };
  }, [propertyId, attempt, setSession]);
  return useCallback(() => setAttempt((count) => count + 1), []);
}
