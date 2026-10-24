"use client";

import { useId } from "react";
import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { ptBR } from "@/i18n/pt-BR";
import type { ComparisonRow } from "@/server/analysis/interpret-analysis";
import { ResultsCardHeader } from "./results-card-header";
import { chartValueFormatter, comparisonCharts, type ComparisonChartView } from "./results-view-model";

const texts = ptBR.analysis.results.chart;

const chartConfig = {
  before: { label: texts.before, color: "var(--chart-1)" },
  after: { label: texts.after, color: "var(--chart-2)" },
} satisfies ChartConfig;

const CHART_MARGIN = { top: 24, right: 8, bottom: 0, left: 8 };

/** Text alternative: each chart is described by an sr-only summary plus a pointer to the comparison table. */
export function ComparisonChart({ rows }: { rows: ComparisonRow[] }) {
  const charts = comparisonCharts(rows);
  const referenceId = useId();

  return (
    <Card>
      <ResultsCardHeader id="results-chart-title" title={texts.title} description={texts.description} />
      <CardContent className="flex flex-col gap-4">
        <ChartLegendList />
        <p id={referenceId} className="sr-only">
          {texts.tableReference}
        </p>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {charts.map((chart) => (
            <IndicatorChart key={chart.key} chart={chart} referenceId={referenceId} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function ChartLegendList() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-hidden="true">
      <li className="flex items-center gap-1.5">
        <span className="size-3 shrink-0 rounded-sm bg-chart-1" />
        {texts.before}
      </li>
      <li className="flex items-center gap-1.5">
        <span className="size-3 shrink-0 rounded-sm bg-chart-2" />
        {texts.after}
      </li>
    </ul>
  );
}

function IndicatorChart({ chart, referenceId }: { chart: ComparisonChartView; referenceId: string }) {
  const summaryId = useId();
  const formatValue = chartValueFormatter(chart.unit);

  return (
    <li className="rounded-lg border p-3">
      <figure aria-describedby={`${summaryId} ${referenceId}`} className="flex flex-col gap-2">
        <figcaption className="text-sm font-medium">{chart.title}</figcaption>
        <p id={summaryId} className="sr-only">
          {chart.summary}
        </p>
        <ChartContainer config={chartConfig} aria-hidden="true" className="aspect-4/3 w-full">
          <BarChart data={chart.data} margin={CHART_MARGIN} barGap={8}>
            <XAxis dataKey="indicator" hide />
            <YAxis hide domain={[0, "auto"]} />
            <Bar dataKey="before" fill="var(--color-before)" radius={4} isAnimationActive={false}>
              <LabelList dataKey="before" position="top" formatter={formatValue} className="fill-foreground text-xs" />
            </Bar>
            <Bar dataKey="after" fill="var(--color-after)" radius={4} isAnimationActive={false}>
              <LabelList dataKey="after" position="top" formatter={formatValue} className="fill-foreground text-xs" />
            </Bar>
          </BarChart>
        </ChartContainer>
      </figure>
    </li>
  );
}
