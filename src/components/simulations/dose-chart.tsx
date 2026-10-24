"use client";

import { Bar, BarChart, LabelList, XAxis, YAxis, type LabelProps } from "recharts";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DoseChartModel } from "./simulation-results-model";

const texts = ptBR.simulations.results;

const chartConfig = {
  value: { label: texts.dose, color: "var(--primary)" },
} satisfies ChartConfig;

/** Room for the product name above each bar and the value label after it. */
const CHART_MARGIN = { top: 20, right: 112, bottom: 0, left: 0 };

/** Chart height grows with the number of compared products (1 to 6). */
const heightByCount: Record<number, string> = {
  1: "h-20",
  2: "h-36",
  3: "h-52",
  4: "h-68",
  5: "h-84",
  6: "h-100",
};

export function DoseChart({ chart }: { chart: DoseChartModel }) {
  const description = fillTemplate(texts.chartDescription, { unit: chart.unit });
  const heightClassName = heightByCount[chart.items.length] ?? "h-100";

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex flex-col gap-0.5">
        <span className="font-medium">{texts.chartTitle}</span>
        <span className="text-xs text-muted-foreground">{description}</span>
      </figcaption>
      <ChartContainer
        config={chartConfig}
        role="img"
        aria-label={chart.ariaLabel}
        className={cn("aspect-auto w-full", heightClassName)}
      >
        <BarChart data={chart.items} layout="vertical" margin={CHART_MARGIN} barCategoryGap="35%">
          <XAxis type="number" dataKey="value" hide />
          <YAxis type="category" dataKey="label" hide />
          <Bar dataKey="value" fill="var(--color-value)" radius={4} isAnimationActive={false}>
            <LabelList dataKey="label" content={BarNameLabel} />
            <LabelList dataKey="formatted" position="right" className="fill-foreground" />
          </Bar>
        </BarChart>
      </ChartContainer>
    </figure>
  );
}

/** Product name drawn above its bar, so long names never squeeze the bars on small screens. */
function BarNameLabel({ x, y, value }: LabelProps) {
  return (
    <text x={Number(x)} y={Number(y) - 6} className="fill-muted-foreground text-xs">
      {value}
    </text>
  );
}
