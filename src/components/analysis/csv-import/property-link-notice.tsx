import { useRef, type ReactNode } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useFocusOnMount } from "./use-focus-on-mount";

type NoticeProps = { children: ReactNode; variant?: "default" | "destructive" };

/** Takes focus when it appears: the focus announces it, so it carries no live role of its own. */
export function PropertyLinkNotice({ children, variant = "default" }: NoticeProps) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusOnMount(ref);
  return (
    <Alert ref={ref} role="note" tabIndex={-1} variant={variant} className="outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
