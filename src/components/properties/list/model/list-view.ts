import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { AccountResult } from "@/server/account";
import type { PropertySummary } from "@/server/properties/properties-repository";

const texts = ptBR.properties.list;

export type PropertyRow = { id: string; name: string; municipality: string; area: string };

export type PropertiesListView =
  | { kind: "list"; rows: PropertyRow[] }
  | { kind: "empty" }
  | { kind: "unavailable" }
  | { kind: "signIn" };

const areaFormat = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function rowOf(property: PropertySummary): PropertyRow {
  return {
    id: property.id,
    name: property.name,
    municipality: property.municipality ?? texts.municipalityNotInformed,
    area: fillTemplate(texts.areaValue, { area: areaFormat.format(property.areaHa) }),
  };
}

/** What the list shows for the server result. The server already orders it, newest first (CA03). */
export function propertiesListView(result: AccountResult<PropertySummary[]>): PropertiesListView {
  if (!result.ok) return { kind: result.reason === "unauthenticated" ? "signIn" : "unavailable" };
  if (result.data.length === 0) return { kind: "empty" };
  return { kind: "list", rows: result.data.map(rowOf) };
}
