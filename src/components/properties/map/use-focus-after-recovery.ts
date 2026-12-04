"use client";

import { useEffect, useRef } from "react";
import { LIST_HEADING_ID } from "@/components/properties/list/focus-ids";
import type { PropertyMapView } from "./model/map-view";

/** After a successful "try again" the alert and its button are gone: focus goes to the list heading. */
export function useFocusAfterRecovery(kind: PropertyMapView["kind"]) {
  const previous = useRef(kind);
  useEffect(() => {
    const recovered = previous.current === "unavailable" && kind !== "unavailable";
    previous.current = kind;
    if (recovered) document.getElementById(LIST_HEADING_ID)?.focus();
  }, [kind]);
}
