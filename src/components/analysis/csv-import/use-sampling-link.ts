"use client";

import { useState } from "react";
import type { LinkedProperty } from "./model/property-link";
import { linkAfter, type SamplingLinkEvent } from "./model/sampling-link";

/** The sampling's link: the state shows it; the form source keeps it for the next interpretations. */
export function useSamplingLink(updateLink: (linked: LinkedProperty | null) => void) {
  const [linkedProperty, setLinkedProperty] = useState<LinkedProperty | null>(null);
  const changeLink = (linked: LinkedProperty | null) => {
    setLinkedProperty(linked);
    updateLink(linked);
  };
  const resetLink = (event: SamplingLinkEvent) => changeLink(linkAfter(event));
  return { linkedProperty, changeLink, resetLink };
}
