"use client";

import { useCallback } from "react";

/**
 * MapLibre makes the root element of a marker with a popup the single Tab stop and toggles the popup
 * on Enter/Space there. The dot is only a child, so this gives that root the button role and its name,
 * instead of a second, nested tab stop.
 */
export function useMarkerRootLabel(label: string) {
  return useCallback(
    (dot: HTMLElement | null) => {
      const root = dot?.closest<HTMLElement>(".maplibregl-marker");
      if (!root) return;
      root.setAttribute("role", "button");
      root.setAttribute("aria-label", label);
    },
    [label],
  );
}
