import { Separator } from "@/components/ui/separator";
import { ptBR } from "@/i18n/pt-BR";

const texts = ptBR.analysis.results;

export function ResultsSectionHeader({ id }: { id: string }) {
  return (
    <header className="flex flex-col gap-2">
      <Separator />
      <h2 id={id} className="pt-2 text-xl font-semibold">
        {texts.title}
      </h2>
      <p className="text-sm text-muted-foreground">{texts.description}</p>
    </header>
  );
}
