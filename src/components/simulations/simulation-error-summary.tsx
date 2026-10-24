import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ptBR } from "@/i18n/pt-BR";
import type { FieldErrors } from "@/server/schemas/parse";
import { errorSummary, type FormValues } from "./simulation-form-model";

export function SimulationErrorSummary({ fieldErrors, values }: { fieldErrors: FieldErrors; values: FormValues }) {
  const summary = errorSummary(fieldErrors, values);
  if (summary === null) return null;

  return (
    <Alert variant="destructive">
      <AlertCircle aria-hidden="true" />
      <AlertTitle>{ptBR.simulations.errors.title}</AlertTitle>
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
