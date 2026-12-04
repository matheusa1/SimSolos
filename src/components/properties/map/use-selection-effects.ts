"use client";

import { useEffect, useEffectEvent, type RefObject } from "react";
import { selectedMessage } from "./announcement-messages";
import { propertyItemId } from "./item-focus";
import type { PropertySelection } from "./use-property-selection";

const SIDE_BY_SIDE = "(min-width: 64rem)";

/**
 * Reacts to each choice: announces its details and, side by side only (stacked, the page scrolls to the
 * map instead), brings its card into view in the list.
 */
export function useSelectionEffects(
  { selected, visit }: PropertySelection,
  createdIdRef: RefObject<string | null>,
  announce: (message: string) => void,
) {
  const react = useEffectEvent(() => {
    if (!selected) return;
    announce(selectedMessage(selected, createdIdRef.current === selected.id));
    createdIdRef.current = null;
    if (!window.matchMedia(SIDE_BY_SIDE).matches) return;
    document.getElementById(propertyItemId(selected.id))?.scrollIntoView({ block: "nearest" });
  });
  useEffect(() => react(), [selected?.id, visit]);
}
