import { CircleAlert, CircleX } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import type { SampleStatus } from "./model/sample-types";

const texts = ptBR.csvImport.samples.status;

const MARKS = {
  incomplete: {
    Icon: CircleAlert,
    text: texts.incomplete,
    tone: "opacity-90",
    selectedTone: "opacity-90",
  },
  error: {
    Icon: CircleX,
    text: texts.error,
    tone: "text-destructive",
    selectedTone: "",
  },
} as const;

/** Pending marks with text and icon (never color alone); nothing for a complete sample. */
export function SampleStatusMark({
  status,
  selected,
}: {
  status: SampleStatus;
  selected: boolean;
}) {
  if (status === "ok") return null;
  const { Icon, text, tone, selectedTone } = MARKS[status];
  if (status === "incomplete") {
    return (
      <span
        className={cn("inline-flex shrink-0", selected ? selectedTone : tone)}
      >
        <Tooltip>
          <TooltipTrigger
            render={
              <span
                role="img"
                aria-label={text}
                tabIndex={0}
                className="inline-flex shrink-0"
              />
            }
          >
            <Icon aria-hidden="true" className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent>{text}</TooltipContent>
        </Tooltip>
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 text-xs font-normal",
        selected ? selectedTone : tone,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {text}
    </span>
  );
}
