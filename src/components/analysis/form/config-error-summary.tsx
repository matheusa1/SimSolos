import type { Ref } from "react";
import { Settings, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import type { AnalysisFieldErrors } from "@/server/analysis/interpret-analysis";
import { configGeneralMessages, hasConfigErrors } from "../analysis-errors-model";
import { summaryFocusClassName } from "./input-error-summary";

const texts = ptBR.analysis.config.errors;

type ConfigErrorSummaryProps = {
  fieldErrors: AnalysisFieldErrors;
  onOpenConfig: () => void;
  ref: Ref<HTMLDivElement>;
};

/** Settings errors are shown inside the modal; this alert points there from the form. */
export function ConfigErrorSummary({ fieldErrors, onOpenConfig, ref }: ConfigErrorSummaryProps) {
  if (!hasConfigErrors(fieldErrors)) return null;

  return (
    <Alert ref={ref} tabIndex={-1} variant="destructive" className={summaryFocusClassName}>
      <TriangleAlert aria-hidden="true" />
      <AlertTitle>{texts.title}</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-2">
        <p>{texts.description}</p>
        {configGeneralMessages(fieldErrors).map((message) => (
          <p key={message}>{message}</p>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-haspopup="dialog"
          onClick={onOpenConfig}
          className="h-10 md:h-7"
        >
          <Settings aria-hidden="true" />
          {texts.open}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
