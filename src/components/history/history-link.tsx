import type { ComponentProps } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type HistoryLinkProps = ComponentProps<typeof Link> & { variant?: "default" | "outline" };

/** A link that looks like a button, tall enough to be tapped. */
export function HistoryLink({ variant = "default", className, ...props }: HistoryLinkProps) {
  return <Link {...props} className={cn(buttonVariants({ variant }), "h-10 md:h-8", className)} />;
}
