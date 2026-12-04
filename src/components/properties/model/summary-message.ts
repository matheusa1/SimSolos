import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { DrawStatus, DrawSummary } from "./draw-summary";

export type SummaryMessage = {
  key: DrawStatus;
  values: { count: string; vertices: string; area: string };
};

const texts = ptBR.properties.map;
const countFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const areaFormat = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pluralRules = new Intl.PluralRules("pt-BR");

/** "1 vértice" / "N vértices". */
function verticesLabel(count: number, formatted: string): string {
  const form = pluralRules.select(count) === "one" ? "one" : "other";
  return fillTemplate(texts.vertexCount[form], { count: formatted });
}

/** Announce key and pt-BR formatted values for the draft summary (CA18). */
export function summaryMessage(summary: DrawSummary): SummaryMessage {
  const count = countFormat.format(summary.vertexCount);
  return {
    key: summary.status,
    values: { count, vertices: verticesLabel(summary.vertexCount, count), area: areaFormat.format(summary.areaDisplay) },
  };
}

/** Screen-reader text for the draft summary. */
export function summaryText(summary: DrawSummary): string {
  const { key, values } = summaryMessage(summary);
  return fillTemplate(texts.announce[key], values);
}

/** Visible area label, always in hectares. */
export function summaryAreaText(summary: DrawSummary): string {
  return fillTemplate(texts.areaValue, summaryMessage(summary).values);
}
