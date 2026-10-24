import { CircleHelp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import { InterpretationRuleBlock } from "./interpretation-rule-block";
import { attributesWithoutRuleLabels, interpretationRuleViews } from "./references-view-model";

const { interpretation } = ptBR.references;

export function InterpretationTablesCard() {
  const rules = interpretationRuleViews();
  const withoutRule = attributesWithoutRuleLabels().join(", ");

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="interpretation-tables-title" className="text-lg font-semibold">
            {interpretation.title}
          </h2>
        </CardTitle>
        <CardDescription>{interpretation.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {rules.map((rule) => (
            <InterpretationRuleBlock key={rule.id} rule={rule} />
          ))}
        </div>
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <CircleHelp aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            <span className="font-medium text-foreground">{withoutRule}</span>
            {": "}
            {interpretation.withoutRule}
          </span>
        </p>
      </CardContent>
    </Card>
  );
}
