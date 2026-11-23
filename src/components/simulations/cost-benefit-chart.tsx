"use client";

import { useId } from "react";
import { CartesianGrid, LabelList, Scatter, ScatterChart, XAxis, YAxis, type LabelProps } from "recharts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { labelSide } from "./cost-benefit-label-side";
import type { CostBenefitModel, CostBenefitPoint } from "./simulation-results-model";

const texts = ptBR.simulations.costBenefit;

const chartConfig = {
  benefit: { label: texts.title, color: "var(--chart-1)" },
} satisfies ChartConfig;

/** Room on the right for the product name drawn beside the last points. */
const CHART_MARGIN = { top: 28, right: 16, bottom: 24, left: 8 };

export function CostBenefitChart({ costBenefit }: { costBenefit: CostBenefitModel }) {
  if (costBenefit.status === "hidden") return null;
  if (costBenefit.status === "needMorePrices") return <Warning text={costBenefit.warning} />;

  return <ChartFigure costBenefit={costBenefit} />;
}

function ChartFigure({ costBenefit }: { costBenefit: CostBenefitModel }) {
  const listId = useId();

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex flex-col gap-0.5">
        <span className="font-medium">{texts.title}</span>
        <span className="text-xs text-muted-foreground">{costBenefit.benefitLabel}</span>
      </figcaption>
      <ScatterBody costBenefit={costBenefit} describedBy={listId} />
      <PointsList id={listId} points={costBenefit.points} unit={costBenefit.benefitUnit} />
      <Warning text={costBenefit.warning} />
    </figure>
  );
}

function ScatterBody({ costBenefit, describedBy }: { costBenefit: CostBenefitModel; describedBy: string }) {
  const label = fillTemplate(texts.chartLabel, { benefit: costBenefit.benefitLabel });

  return (
    <ChartContainer config={chartConfig} role="img" aria-label={label} aria-describedby={describedBy} className="aspect-auto h-64 min-h-48 w-full sm:h-80">
      <ScatterChart accessibilityLayer={false} margin={CHART_MARGIN}>
        <CartesianGrid />
        <XAxis type="number" dataKey="cost" name={texts.xAxis} tickCount={3} minTickGap={16} label={{ value: texts.xAxis, position: "insideBottom", offset: -16 }} />
        <YAxis type="number" dataKey="benefit" width={40} domain={[0, (max: number) => max * 1.15]} />
        <Scatter data={costBenefit.points} fill="var(--color-benefit)" isAnimationActive={false}>
          <LabelList dataKey="label" content={pointNameLabel(costBenefit.points)} />
        </Scatter>
      </ScatterChart>
    </ChartContainer>
  );
}

/** Product name beside its point, flipped to the left in the right half so it is never cut. */
function pointNameLabel(points: CostBenefitPoint[]) {
  return function PointNameLabel({ x, y, value, index }: LabelProps) {
    const side = labelSide(points, index ?? 0);
    return (
      <text x={Number(x) + side * 8} y={Number(y) - 8} textAnchor={side === 1 ? "start" : "end"} className="fill-muted-foreground text-xs">
        {value}
      </text>
    );
  };
}

/** Screen-reader alternative with the same values the chart plots. */
function PointsList({ id, points, unit }: { id: string; points: CostBenefitPoint[]; unit: string }) {
  return (
    <ul id={id} className="sr-only">
      {points.map((point) => (
        <li key={point.id}>
          {fillTemplate(texts.point, { product: point.label, cost: point.costFormatted, benefit: point.benefitFormatted, unit })}
        </li>
      ))}
    </ul>
  );
}

function Warning({ text }: { text: string | null }) {
  if (text === null) return null;

  return (
    <Alert>
      <AlertDescription>{text}</AlertDescription>
    </Alert>
  );
}
