"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

type SamplesNavButtonProps = { enabled: boolean; onClick: () => void; children: ReactNode };

function ignore() {}

/** Looks disabled at the limits but stays focusable (aria-disabled), so keyboard focus is never lost. */
export function SamplesNavButton({ enabled, onClick, children }: SamplesNavButtonProps) {
  const handleClick = enabled ? onClick : ignore;
  return (
    <Button
      type="button"
      variant="outline"
      aria-disabled={!enabled || undefined}
      onClick={handleClick}
      className="h-10 min-w-0 aria-disabled:pointer-events-none aria-disabled:opacity-50 md:h-8"
    >
      {children}
    </Button>
  );
}
