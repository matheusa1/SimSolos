import { ClipboardList } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";

export function AnalysisResultsPlaceholder() {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
        <ClipboardList aria-hidden="true" className="size-6 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{ptBR.analysis.results.placeholder}</p>
      </CardContent>
    </Card>
  );
}
