"use client";

import type { ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ptBR } from "@/i18n/pt-BR";
import type { ClassStatus } from "@/reference-data";

type StatusTooltipProps = { status: ClassStatus | null; children: ReactNode };

/**
 * Hover explanation of an attention class. The badge already states the status in text for screen
 * readers, so the tooltip is a complement and the badge stays a non-focusable label.
 */
export function StatusTooltip({ status, children }: StatusTooltipProps) {
  if (status !== "attention") return children;

  return (
    <Tooltip>
      <TooltipTrigger render={<span />} className="inline-flex cursor-help">
        {children}
      </TooltipTrigger>
      <TooltipContent>{ptBR.common.statusTooltip.attention}</TooltipContent>
    </Tooltip>
  );
}
