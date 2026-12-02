import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { AvailabilityNotice } from "./model/availability-notice";

type NoticeProps = { notice: AvailabilityNotice | null };

/** Always mounted, so the loading and unavailable notices are announced politely. */
export function AvailabilityStatus({ notice }: NoticeProps) {
  return (
    <div role="status" className="empty:sr-only">
      <NoticeContent notice={notice} />
    </div>
  );
}

/** `note` instead of the Alert default, which would interrupt: the region around it is polite. */
function NoticeContent({ notice }: NoticeProps) {
  if (notice === null) return null;
  if (notice.kind === "loading") return <p className="text-sm text-muted-foreground">{notice.text}</p>;
  return (
    <Alert role="note" variant="destructive">
      <AlertTriangle aria-hidden="true" />
      <AlertDescription>{notice.text}</AlertDescription>
    </Alert>
  );
}
