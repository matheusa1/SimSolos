import type * as React from "react";
import { Card, CardContent } from "@/components/ui/card";

type HistoryMessageCardProps = { title: string; text: string; headingId: string; children: React.ReactNode };

/** A state of the history without a list: what happened and what to do next. */
export function HistoryMessageCard({ title, text, headingId, children }: HistoryMessageCardProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-3">
        <h2
          id={headingId}
          tabIndex={-1}
          className="rounded-sm text-lg font-semibold wrap-anywhere outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{text}</p>
        <div className="flex flex-wrap gap-2">{children}</div>
      </CardContent>
    </Card>
  );
}
