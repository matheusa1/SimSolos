"use client";

import { useEffect } from "react";
import { useMap } from "@/components/ui/map";

/** Re-measure after the page or dialog has committed the map container to the client layout. */
export function ResizeMapAfterMount() {
  const { map } = useMap();

  useEffect(() => {
    if (!map) return;
    const frame = window.requestAnimationFrame(() => map.resize());
    return () => window.cancelAnimationFrame(frame);
  }, [map]);

  return null;
}
