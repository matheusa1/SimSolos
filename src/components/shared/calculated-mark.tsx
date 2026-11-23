import { Badge } from "@/components/ui/badge";
import { ptBR } from "@/i18n/pt-BR";

const texts = ptBR.csvImport.samples;

export const calculatedHintId = (fieldId: string) => `${fieldId}-calculated`;

/** "calculado" badge next to a field label; the hint is the field's accessible description. */
export function CalculatedMark({ id, calculated }: { id: string; calculated?: boolean }) {
  if (!calculated) return null;
  return (
    <>
      <Badge variant="secondary">{texts.calculated}</Badge>
      <span id={calculatedHintId(id)} className="sr-only">
        {texts.calculatedHint}
      </span>
    </>
  );
}
