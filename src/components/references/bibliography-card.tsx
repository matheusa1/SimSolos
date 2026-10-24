import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import { bibliography } from "./references-view-model";

export function BibliographyCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg font-semibold">{ptBR.references.bibliography.title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-3">
          {bibliography().map((entry) => (
            <li key={entry.id} className="break-words">
              {entry.citation}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
