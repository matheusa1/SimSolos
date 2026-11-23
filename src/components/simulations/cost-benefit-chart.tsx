"use client";

import { useId } from "react";
import { CartesianGrid, LabelList, Scatter, ScatterChart, Tooltip, XAxis, YAxis, type LabelProps, type TooltipContentProps } from "recharts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate, formatNumber } from "@/lib/format";
import { labelSide } from "./cost-benefit-label-side";
import type { CostBenefitModel, CostBenefitPoint } from "./simulation-results-model";

const texts = ptBR.simulations.costBenefit;

const chartConfig = {
  cost: { label: texts.title, color: "var(--chart-1)" },
} satisfies ChartConfig;

/** Room on the right for the product name drawn beside the last points. */
const CHART_MARGIN = { top: 40, right: 16, bottom: 24, left: 16 };

const formatTick = (value: unknown) => formatNumber(Number(value), "none");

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
        <span className="text-xs text-muted-foreground">{costBenefit.doseLabel}</span>
      </figcaption>
      <ScatterBody costBenefit={costBenefit} describedBy={listId} />
      <PointsList id={listId} points={costBenefit.points} unit={costBenefit.doseUnit} />
      <Warning text={costBenefit.warning} />
    </figure>
  );
}

function ScatterBody({ costBenefit, describedBy }: { costBenefit: CostBenefitModel; describedBy: string }) {
  const label = fillTemplate(texts.chartLabel, { unit: costBenefit.doseUnit });

  return (
    <ChartContainer config={chartConfig} role="img" aria-label={label} aria-describedby={describedBy} className="aspect-auto h-64 min-h-48 w-full sm:h-80">
      <ScatterChart accessibilityLayer={false} margin={CHART_MARGIN}>
        <CartesianGrid />
        <XAxis type="number" dataKey="dose" name={costBenefit.doseLabel} tickCount={3} minTickGap={16} tickFormatter={formatTick} label={{ value: costBenefit.doseLabel, position: "insideBottom", offset: -16 }} />
        <YAxis type="number" dataKey="cost" name={texts.yAxis} width={56} domain={[0, "auto"]} tickFormatter={formatTick} label={{ value: texts.yAxis, angle: -90, position: "insideLeft", offset: 4 }} />
        <Tooltip cursor={false} content={<PointTooltip unit={costBenefit.doseUnit} />} />
        <Scatter data={costBenefit.points} fill="var(--color-cost)" isAnimationActive={false}>
          <LabelList dataKey="label" content={pointNameLabel(costBenefit.points)} />
        </Scatter>
      </ScatterChart>
    </ChartContainer>
  );
}

/** Hover/touch detail of a point; the same values are also in the screen-reader list. */
function PointTooltip({ active, payload, unit }: Partial<TooltipContentProps> & { unit: string }) {
  const point = payload?.[0]?.payload as CostBenefitPoint | undefined;
  if (!active || !point) return null;

  return (
    <div className="rounded-lg border bg-background px-2.5 py-1.5 text-xs shadow-md">
      {fillTemplate(texts.point, { product: point.label, dose: point.doseFormatted, cost: point.costFormatted, unit })}
    </div>
  );
}

/** Product name beside its point (alternating heights so close points do not overlap), flipped to the left in the right half so it is never cut. */
function pointNameLabel(points: CostBenefitPoint[]) {
  return function PointNameLabel({ x, y, value, index }: LabelProps) {
    const side = labelSide(points, index ?? 0);
    const position = index ?? 0;
    return (
      <text x={Number(x) + side * 8} y={Number(y) - (position % 2 === 0 ? 8 : 22)} textAnchor={side === 1 ? "start" : "end"} className="fill-muted-foreground text-xs">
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
          {fillTemplate(texts.point, { product: point.label, dose: point.doseFormatted, cost: point.costFormatted, unit })}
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
