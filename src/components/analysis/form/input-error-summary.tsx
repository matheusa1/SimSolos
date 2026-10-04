import type { Ref } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ptBR } from "@/i18n/pt-BR";
import type { AnalysisFieldErrors } from "@/server/analysis/interpret-analysis";
import { inputErrorSummary } from "../analysis-errors-model";

export const summaryFocusClassName = "scroll-mt-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

type InputErrorSummaryProps = { fieldErrors: AnalysisFieldErrors; ref: Ref<HTMLDivElement> };

/** Receives focus after a failed submission so the errors are announced and in view. */
export function InputErrorSummary({ fieldErrors, ref }: InputErrorSummaryProps) {
  const summary = inputErrorSummary(fieldErrors);
  if (summary === null) return null;

  return (
    <Alert ref={ref} tabIndex={-1} variant="destructive" className={summaryFocusClassName}>
      <AlertCircle aria-hidden="true" />
      <AlertTitle>{ptBR.analysis.form.errors.title}</AlertTitle>
      <AlertDescription>
        <SummaryText text={summary.fieldsText} />
        {summary.messages.map((message) => (
          <p key={message}>{message}</p>
        ))}
      </AlertDescription>
    </Alert>
  );
}

function SummaryText({ text }: { text: string | null }) {
  if (text === null) return null;
  return <p>{text}</p>;
}
