"use client";

import type { ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ptBR } from "@/i18n/pt-BR";

const texts = ptBR.common.pendingReview;

type PendingValueProps = { pending: boolean; children: ReactNode };

/**
 * A value still to be checked against its source: dashed underline plus a hover tooltip, and the same
 * information as text for screen readers. Checked values render plain. Not a tab stop: it is static text,
 * and the visible legend of each card explains the underline to keyboard and touch users.
 */
export function PendingValue({ pending, children }: PendingValueProps) {
  if (!pending) return children;

  return (
    <Tooltip>
      <TooltipTrigger
        render={<span />}
        className="cursor-help underline decoration-warning decoration-dashed decoration-2 underline-offset-4"
      >
        {children}
        <span className="sr-only">{` (${texts.srText})`}</span>
      </TooltipTrigger>
      <TooltipContent>{texts.tooltip}</TooltipContent>
    </Tooltip>
  );
}
