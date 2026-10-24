import { Badge } from "@/components/ui/badge";
import { ptBR } from "@/i18n/pt-BR";

const { home } = ptBR;

export function HomeHero() {
  return (
    <section aria-labelledby="home-title" className="flex flex-col items-start gap-4">
      <Badge variant="outline" className="h-auto whitespace-normal text-left">
        {home.badge}
      </Badge>
      <h1 id="home-title" className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
        {home.title}
      </h1>
      <p className="max-w-3xl text-base text-muted-foreground md:text-lg">{home.subtitle}</p>
    </section>
  );
}
