import type { Unit } from "@/agronomy/types";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate, formatQuantity } from "@/lib/format";
import type { AnalysisListItem, AnalysisSummary } from "@/server/history/types";

const texts = ptBR.history;
const { attributes } = ptBR.common;

export type SummaryEntryView = { key: string; label: string; value: string };

export type HistoryItemView = {
  id: string;
  title: string;
  /** The sample identification, only when the title is the name. */
  sampleText: string | null;
  /** Current name for the rename field; empty without one. */
  name: string;
  /** ISO instant: it is formatted where the viewer's time zone is known. */
  interpretedAt: string;
  openHref: string;
  summary: SummaryEntryView[];
};

function entry(key: string, label: string, value: number, unit: Unit): SummaryEntryView {
  return { key, label, value: formatQuantity(value, unit) };
}

function summaryEntries(summary: AnalysisSummary): SummaryEntryView[] {
  return [
    entry("clayPercent", attributes.clay, summary.clayPercent, "percent"),
    entry("phCaCl2", attributes.phCaCl2, summary.phCaCl2, "pH"),
    entry("phosphorus", attributes.phosphorus, summary.phosphorus, "mg/dm3"),
    entry("potassium", attributes.potassium, summary.potassium, summary.potassiumUnit),
    entry("carbon", attributes.carbon, summary.carbon, "g/dm3"),
  ];
}

function sampleText({ name, sampleLabel }: AnalysisListItem): string | null {
  if (!name || !sampleLabel) return null;
  return fillTemplate(texts.sample, { label: sampleLabel });
}

export function historyItemView(item: AnalysisListItem): HistoryItemView {
  return {
    id: item.id,
    title: item.name || item.sampleLabel || texts.untitled,
    sampleText: sampleText(item),
    name: item.name ?? "",
    interpretedAt: item.lastInterpretedAt.toISOString(),
    openHref: `/analysis?analysis=${encodeURIComponent(item.id)}`,
    summary: summaryEntries(item.summary),
  };
}
