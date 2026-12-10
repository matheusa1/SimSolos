"use client";

import { useRef } from "react";
import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import type { SyncNotice } from "./model/sampling-sync-notice";

type NoticeProps = { notice: SyncNotice; onRetry: () => void };

/**
 * Always mounted with the screen, so a failure to save the sampling is announced politely and stays
 * visible while it is the latest outcome (CA02).
 */
export function SyncFailedNotice({ notice, onRetry }: NoticeProps) {
  const regionRef = useRef<HTMLDivElement>(null);
  // The button goes away once the retry succeeds, so focus moves to the region that stays.
  const retry = () => {
    regionRef.current?.focus();
    onRetry();
  };
  return (
    <div ref={regionRef} role="status" tabIndex={-1} className="empty:sr-only">
      <NoticeContent notice={notice} onRetry={retry} />
    </div>
  );
}

function RetryButton({ visible, onRetry }: { visible: boolean; onRetry: () => void }) {
  if (!visible) return null;
  return (
    <Button type="button" variant="outline" onClick={onRetry} className="mt-2 h-10 md:h-8">
      {ptBR.csvImport.samples.syncRetry}
    </Button>
  );
}

/** `note` instead of the Alert default, which would interrupt: the region around it is polite. */
function NoticeContent({ notice, onRetry }: NoticeProps) {
  if (notice === null) return null;
  return (
    <Alert role="note" variant="destructive">
      <AlertTriangle aria-hidden="true" />
      <AlertDescription className="break-words">
        {notice.message}
        <RetryButton visible={notice.retryable} onRetry={onRetry} />
      </AlertDescription>
    </Alert>
  );
}
