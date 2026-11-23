import { CircleAlert, CircleX } from "lucide-react";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import type { SampleStatus } from "./model/sample-types";

const texts = ptBR.csvImport.samples.status;

const MARKS = {
  incomplete: { Icon: CircleAlert, text: texts.incomplete, tone: "opacity-90", selectedTone: "opacity-90" },
  error: { Icon: CircleX, text: texts.error, tone: "text-destructive", selectedTone: "" },
} as const;

/** Pending marks with text and icon (never color alone); nothing for a complete sample. */
export function SampleStatusMark({ status, selected }: { status: SampleStatus; selected: boolean }) {
  if (status === "ok") return null;
  const { Icon, text, tone, selectedTone } = MARKS[status];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 text-xs font-normal", selected ? selectedTone : tone)}>
      <Icon aria-hidden="true" className="size-3.5" />
      {text}
    </span>
  );
}
