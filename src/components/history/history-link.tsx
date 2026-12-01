"use client";

import type { ComponentProps, MouseEvent } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCloseHistory } from "./drawer/use-history-drawer";
import { shouldCloseOnClick } from "./model/close-click";

type HistoryLinkProps = ComponentProps<typeof Link> & { variant?: "default" | "outline" };

/** A link that looks like a button, tall enough to be tapped; it closes the drawer when it navigates. */
export function HistoryLink({ variant = "default", className, onClick, ...props }: HistoryLinkProps) {
  const closeHistory = useCloseHistory();
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (shouldCloseOnClick(event)) closeHistory?.();
  };
  return <Link {...props} onClick={handleClick} className={cn(buttonVariants({ variant }), "h-10 md:h-8", className)} />;
}
