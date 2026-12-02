import { Alert, AlertDescription } from "@/components/ui/alert";
import { ptBR } from "@/i18n/pt-BR";

export function PropertiesUnavailable() {
  return (
    <Alert variant="destructive" role="alert">
      <AlertDescription>{ptBR.properties.list.unavailable}</AlertDescription>
    </Alert>
  );
}
