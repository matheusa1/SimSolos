"use client";

import { cn } from "@/lib/utils";
import { useHistoryDrawer } from "./use-history-drawer";

type HistoryOpenButtonProps = { className?: string; children: React.ReactNode };

/** The one place where a control opens the history drawer; callers only give it a look. */
export function HistoryOpenButton({ className, children }: HistoryOpenButtonProps) {
  const { openHistory } = useHistoryDrawer();
  return (
    <button type="button" aria-haspopup="dialog" onClick={openHistory} className={cn("cursor-pointer", className)}>
      {children}
    </button>
  );
}
