import type { Unit } from "@/agronomy/types";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate, formatQuantity } from "@/lib/format";
import type { HistoryListItem } from "@/server/history/history-types";
import type { AnalysisListItem, AnalysisSummary } from "@/server/history/types";
import { samplingItemView } from "./sampling-item-view";

const texts = ptBR.history;
const { attributes } = ptBR.common;

export type SummaryEntryView = { key: string; label: string; value: string };

export type HistoryItemView = {
  kind: "analysis" | "sampling";
  id: string;
  title: string;
  /** The sample identification, only when the title is the name. */
  sampleText: string | null;
  /** Current name for the rename field; empty without one. */
  name: string;
  /** ISO instant: it is formatted where the viewer's time zone is known. */
  interpretedAt: string;
  openHref: string;
  /** "Propriedade: {name}" when the analysis is linked to one; null otherwise. */
  propertyText: string | null;
  /** Extra line of a sampling ("{n} amostras, {m} posicionadas"); null for analyses. */
  detailText: string | null;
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

type Identification = Pick<AnalysisListItem, "name" | "sampleLabel">;

function sampleText({ name, sampleLabel }: Identification): string | null {
  if (!name || !sampleLabel) return null;
  return fillTemplate(texts.sample, { label: sampleLabel });
}

/** How a saved analysis is identified: its name, else the sample; the sample goes apart only with a name. */
export function analysisHeading(analysis: Identification): { title: string; sampleText: string | null } {
  return { title: analysis.name || analysis.sampleLabel || texts.untitled, sampleText: sampleText(analysis) };
}

export function propertyText(propertyName: string | null): string | null {
  if (!propertyName) return null;
  return fillTemplate(ptBR.properties.history.propertyLabel, { name: propertyName });
}

function analysisItemView(item: AnalysisListItem): HistoryItemView {
  return {
    kind: "analysis",
    id: item.id,
    ...analysisHeading(item),
    name: item.name ?? "",
    interpretedAt: item.lastInterpretedAt.toISOString(),
    openHref: `/analysis?analysis=${encodeURIComponent(item.id)}`,
    propertyText: propertyText(item.propertyName),
    detailText: null,
    summary: summaryEntries(item.summary),
  };
}

/** The view of an analysis or of a sampling of the history. */
export function historyItemView(item: HistoryListItem): HistoryItemView {
  return item.kind === "sampling" ? samplingItemView(item) : analysisItemView(item);
}
