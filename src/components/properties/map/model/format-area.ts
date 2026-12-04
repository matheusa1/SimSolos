import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";

const areaFormat = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatArea(hectares: number): string {
  return fillTemplate(ptBR.properties.list.areaValue, { area: areaFormat.format(hectares) });
}

export function municipalityText(municipality: string | null): string {
  return municipality ?? ptBR.properties.list.municipalityNotInformed;
}
