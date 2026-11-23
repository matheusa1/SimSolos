"use client";

import { CalculationTrace } from "@/components/shared/calculation-trace";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import { CostBenefitChart } from "./cost-benefit-chart";
import { DoseChart } from "./dose-chart";
import { DoseTable } from "./dose-table";
import { GypsumCriteriaSummary } from "./gypsum-criteria-summary";
import type { SimulationResultModel } from "./simulation-results-model";

const texts = ptBR.simulations.results;

export function SimulationResults({ model }: { model: SimulationResultModel | null }) {
  if (model === null) return null;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>
            <h2>{texts.title}</h2>
          </CardTitle>
          <CardDescription>{texts.description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <GypsumCriteriaSummary criteria={model.gypsumCriteria} />
          <DoseTable table={model.table} />
          <DoseChart chart={model.chart} />
          <CostBenefitChart costBenefit={model.costBenefit} />
        </CardContent>
      </Card>
      <CalculationTrace groups={model.traceGroups} />
    </div>
  );
}
