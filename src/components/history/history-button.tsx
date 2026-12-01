import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { HistoryOpenButton } from "./drawer/history-open-button";

type HistoryButtonProps = { variant?: "default" | "outline"; className?: string; children: React.ReactNode };

/** Same look as HistoryLink, but opens the history drawer instead of navigating. */
export function HistoryButton({ variant = "default", className, children }: HistoryButtonProps) {
  return <HistoryOpenButton className={cn(buttonVariants({ variant }), "h-10 md:h-8", className)}>{children}</HistoryOpenButton>;
}
