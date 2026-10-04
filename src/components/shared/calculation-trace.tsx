"use client";

import type { CalculationStep } from "@/agronomy/types";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { TraceStepList } from "./trace-step-list";

export { TraceStepList } from "./trace-step-list";

/** `label` overrides the pt-BR group label looked up by `key`. */
export type TraceGroup = { key: string; steps: CalculationStep[]; label?: string };

export type CalculationTraceProps = {
  groups: TraceGroup[];
  title?: string;
  description?: string;
  defaultOpen?: boolean;
};

export function CalculationTrace({ groups, title, description, defaultOpen = false }: CalculationTraceProps) {
  const heading = title ?? ptBR.trace.title;
  const subheading = description ?? ptBR.trace.description;
  const openGroups = defaultOpen ? groups.map((group) => group.key) : [];

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>
          <h2>{heading}</h2>
        </CardTitle>
        <CardDescription>{subheading}</CardDescription>
      </CardHeader>
      <CardContent>
        <Accordion multiple defaultValue={openGroups}>
          {groups.map((group) => (
            <TraceGroupItem key={group.key} group={group} />
          ))}
        </Accordion>
      </CardContent>
    </Card>
  );
}

function groupLabel({ key, label }: TraceGroup): string {
  if (label !== undefined) return label;
  const labels: Record<string, string> = ptBR.trace.groups;
  return labels[key] ?? key;
}

function stepsCountLabel(count: number): string {
  if (count === 1) return ptBR.trace.stepsCountOne;
  return fillTemplate(ptBR.trace.stepsCount, { count });
}

function TraceGroupItem({ group }: { group: TraceGroup }) {
  const label = groupLabel(group);
  const count = stepsCountLabel(group.steps.length);

  return (
    <AccordionItem value={group.key}>
      <AccordionTrigger className="min-h-11 items-center gap-2 md:min-h-0">
        <span className="flex flex-1 flex-wrap items-center gap-2">
          <span>{label}</span>
          <Badge variant="secondary">{count}</Badge>
        </span>
      </AccordionTrigger>
      <AccordionContent>
        <TraceStepList steps={group.steps} />
      </AccordionContent>
    </AccordionItem>
  );
}
