"use client";

import { useSyncExternalStore } from "react";
import { shownInterpretedAt } from "./model/interpreted-at";

const subscribeNever = () => () => {};

/**
 * The server does not know the viewer's time zone: it renders (and hydration repeats) the UTC text,
 * and React renders again with the local one right after, without a mismatch.
 */
export function LocalDateTime({ iso }: { iso: string }) {
  const inViewerZone = useSyncExternalStore(subscribeNever, () => true, () => false);
  return <time dateTime={iso}>{shownInterpretedAt(iso, inViewerZone)}</time>;
}
