"use client";

import { useMemo } from "react";
import type { DrawState } from "../model/draw-state";
import { drawSummary } from "../model/draw-summary";
import { summaryAreaText, summaryText } from "../model/summary-message";

interface DrawSummaryStatusProps {
  state: DrawState;
}

/** Visible area plus a polite live region announcing vertices and area (CA18). */
export function DrawSummaryStatus({ state }: DrawSummaryStatusProps) {
  const summary = useMemo(() => drawSummary(state), [state]);
  return (
    <div className="grid gap-1 rounded-md border bg-muted/40 px-3 py-2 text-sm">
      <p className="font-medium">{summaryAreaText(summary)}</p>
      <p role="status" aria-live="polite" aria-atomic="true" className="text-muted-foreground">
        {summaryText(summary)}
      </p>
    </div>
  );
}
