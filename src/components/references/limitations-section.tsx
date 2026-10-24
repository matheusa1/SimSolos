import { Dot } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";

const { limitations } = ptBR.references;

export function LimitationsSection() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
      <LimitationList title={limitations.outOfScope.title} items={limitations.outOfScope.items} />
      <LimitationList title={limitations.resultLimitations.title} items={limitations.resultLimitations.items} />
    </div>
  );
}

function LimitationList({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg font-semibold">{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-1 text-muted-foreground">
              <Dot aria-hidden="true" className="size-5 shrink-0 text-foreground" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
