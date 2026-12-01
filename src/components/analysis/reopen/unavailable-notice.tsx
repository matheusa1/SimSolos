import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ptBR } from "@/i18n/pt-BR";

const texts = ptBR.reopen.unavailable;

const TITLE_ID = "reopen-unavailable-title";

/** The history cannot be read, but a new report can still be interpreted (CA23). */
export function UnavailableNotice({ shown }: { shown: boolean }) {
  if (!shown) return null;
  return (
    <section aria-labelledby={TITLE_ID}>
      <Alert role="note" variant="destructive">
        <AlertTriangle aria-hidden="true" />
        <AlertTitle>
          <h2 id={TITLE_ID}>{texts.title}</h2>
        </AlertTitle>
        <AlertDescription>{texts.text}</AlertDescription>
      </Alert>
    </section>
  );
}
