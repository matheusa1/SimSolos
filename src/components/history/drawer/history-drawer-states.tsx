import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { HistoryMessageCard } from "../history-message-card";

const texts = ptBR.history;

/** Keeps focus inside the drawer when the control that was focused leaves the DOM. */
const focusOnMount = (element: HTMLElement | null) => element?.focus();

export function HistoryDrawerLoading() {
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2 aria-hidden="true" className="animate-spin" />
      {texts.loading}
    </p>
  );
}

export function HistoryDrawerError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert">
      <HistoryMessageCard
        headingRef={focusOnMount}
        headingId="history-error-title" title={texts.error.title} text={texts.error.text}
      >
        <Button onClick={onRetry} className="h-10 md:h-8">
          {texts.error.retry}
        </Button>
      </HistoryMessageCard>
    </div>
  );
}
