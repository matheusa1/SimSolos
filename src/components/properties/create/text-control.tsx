import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const TEXTAREA_CLASS =
  "min-h-24 w-full resize-y min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30";

/** Multi-line control; the design system has no textarea yet, so it borrows the input tokens. */
function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea {...props} className={cn(TEXTAREA_CLASS, className)} />;
}

/** The input of a property field: single line, or multi-line for long texts. */
export function TextControl({ multiline, ...props }: ComponentProps<"input"> & { multiline?: boolean }) {
  if (multiline) return <Textarea {...(props as ComponentProps<"textarea">)} rows={4} />;
  return <Input {...props} className="h-10 md:h-8" />;
}
