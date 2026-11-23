import { Sigma } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ptBR } from "@/i18n/pt-BR";

/** Static notice (no live alert: the samples status region already announces the change). */
export function AverageNotice({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <Alert role="note" className="border-primary/40 bg-primary/10 text-foreground">
      <Sigma aria-hidden="true" />
      <AlertDescription className="text-foreground">{ptBR.csvImport.samples.average.formNotice}</AlertDescription>
    </Alert>
  );
}
