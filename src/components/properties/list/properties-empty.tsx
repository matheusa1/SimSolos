import { Card, CardContent } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import { CreatePropertyLink } from "./create-property-link";
import { LIST_HEADING_ID } from "./focus-ids";

const texts = ptBR.properties.list;

/** No properties yet (CA04): creating the first one is the main action. */
export function PropertiesEmpty() {
  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-3">
        <h2
          id={LIST_HEADING_ID}
          tabIndex={-1}
          className="rounded-sm text-lg font-semibold wrap-anywhere outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {texts.emptyTitle}
        </h2>
        <p className="text-sm text-muted-foreground">{texts.emptyDescription}</p>
        <CreatePropertyLink className="w-full sm:w-auto" />
      </CardContent>
    </Card>
  );
}
