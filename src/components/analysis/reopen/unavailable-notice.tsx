import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ptBR } from "@/i18n/pt-BR";

type NoticeTexts = { title: string; text: string };

type LoadFailedNoticeProps = { shown: boolean; titleId: string; texts: NoticeTexts };

/**
 * A history item could not be opened, but the screen stays usable (CA23; samplings CA09). The region
 * is always mounted, so a failure that shows up during navigation is announced politely; the Alert
 * is a `note`, as its default role would interrupt.
 */
function LoadFailedNotice(props: LoadFailedNoticeProps) {
  return (
    <div role="status" className="empty:sr-only">
      <LoadFailedContent {...props} />
    </div>
  );
}

function LoadFailedContent({ shown, titleId, texts }: LoadFailedNoticeProps) {
  if (!shown) return null;
  return (
    <section aria-labelledby={titleId}>
      <Alert role="note" variant="destructive">
        <AlertTriangle aria-hidden="true" />
        <AlertTitle>
          <h2 id={titleId}>{texts.title}</h2>
        </AlertTitle>
        <AlertDescription>{texts.text}</AlertDescription>
      </Alert>
    </section>
  );
}

/** The history cannot be read, but a new report can still be interpreted (CA23). */
export function UnavailableNotice({ shown }: { shown: boolean }) {
  return <LoadFailedNotice shown={shown} titleId="reopen-unavailable-title" texts={ptBR.reopen.unavailable} />;
}

/** The sampling asked by the address is missing, someone else's or unreadable (CA08, CA09). */
export function SamplingUnavailableNotice({ shown }: { shown: boolean }) {
  return <LoadFailedNotice shown={shown} titleId="sampling-unavailable-title" texts={ptBR.reopen.samplingUnavailable} />;
}
