import { Info } from "lucide-react";
import type { NoteStep } from "@/agronomy/types";
import { noteText } from "@/lib/format";

export function TraceNoteStep({ step }: { step: NoteStep }) {
  const text = noteText(step.key, step.params);

  return (
    <p className="flex items-start gap-1.5 text-sm break-words text-muted-foreground">
      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span className="min-w-0">{text}</span>
    </p>
  );
}
