"use client";

import { Disclaimer } from "@/components/shared/disclaimer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ptBR } from "@/i18n/pt-BR";
import type { ProductKind } from "@/reference-data";
import { ProductSelection } from "./product-selection";
import { SimulationErrorSummary } from "./simulation-error-summary";
import { SimulationInputs } from "./simulation-inputs";
import { SimulationResults } from "./simulation-results";
import { SubmitButton } from "./submit-button";
import { useSimulationPanel } from "./use-simulation-panel";

/** One simulation tab: its own reduced form, product comparison and last result. */
export function SimulationPanel({ kind }: { kind: ProductKind }) {
  const panel = useSimulationPanel(kind);
  const card = ptBR.simulations.inputCard[kind];

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <KindDisclaimer kind={kind} />
      <Card>
        <CardHeader className="border-b">
          <CardTitle>
            <h2>{card.title}</h2>
          </CardTitle>
          <InputCardDescription text={card.description} />
        </CardHeader>
        <CardContent>
          <form noValidate onSubmit={panel.submit} aria-busy={panel.isPending} className="flex flex-col gap-6">
            <SimulationInputs
              kind={kind}
              values={panel.values}
              fieldErrors={panel.fieldErrors}
              onChange={panel.setField}
              disabled={panel.isPending}
            />
            <Separator />
            <ProductSelection
              kind={kind}
              productsState={panel.productsState}
              fieldErrors={panel.fieldErrors}
              submittedIds={panel.submittedIds}
              disabled={panel.isPending}
              onToggle={panel.setProductChecked}
              onParamChange={panel.setProductParam}
              onRestore={panel.restoreProduct}
            />
            <SimulationErrorSummary fieldErrors={panel.fieldErrors} values={panel.values} />
            <SubmitButton isPending={panel.isPending} />
          </form>
        </CardContent>
      </Card>
      <SimulationResults model={panel.model} />
    </div>
  );
}

function InputCardDescription({ text }: { text: string }) {
  if (text === "") return null;
  return <CardDescription>{text}</CardDescription>;
}

/** Gypsum is never a lime substitute: its tab always carries that notice. */
function KindDisclaimer({ kind }: { kind: ProductKind }) {
  if (kind !== "gypsum") return null;
  return <Disclaimer kind="gypsum" />;
}
