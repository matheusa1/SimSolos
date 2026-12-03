"use client";

import { useEffect, useEffectEvent } from "react";

/** Reports each change of the saving state to the host of the form, when it asks for it. */
export function useReportPending(isPending: boolean, onPendingChange?: (isPending: boolean) => void) {
  const report = useEffectEvent((next: boolean) => onPendingChange?.(next));
  useEffect(() => report(isPending), [isPending]);
}
