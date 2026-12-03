import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { SyncNotice } from "./model/sampling-sync-notice";

type NoticeProps = { notice: SyncNotice };

/**
 * Always mounted with the panel, so a failure to save the sampling is announced politely and stays
 * visible while it is the latest outcome (CA02).
 */
export function SyncFailedNotice({ notice }: NoticeProps) {
  return (
    <div role="status" className="empty:sr-only">
      <NoticeContent notice={notice} />
    </div>
  );
}

/** `note` instead of the Alert default, which would interrupt: the region around it is polite. */
function NoticeContent({ notice }: NoticeProps) {
  if (notice === null) return null;
  return (
    <Alert role="note" variant="destructive">
      <AlertTriangle aria-hidden="true" />
      <AlertDescription className="break-words">{notice}</AlertDescription>
    </Alert>
  );
}
