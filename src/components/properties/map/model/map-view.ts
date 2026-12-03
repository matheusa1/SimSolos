import type { AccountResult } from "@/server/account";
import type { PropertyMapItem } from "@/server/properties/property-map-repository";
import { formatArea, municipalityText } from "./format-area";

export type PropertyRow = { id: string; name: string; municipality: string; area: string };

export type PropertyMapView =
  | { kind: "list"; items: PropertyMapItem[] }
  | { kind: "empty" }
  | { kind: "unavailable" }
  | { kind: "signIn" }
  | { kind: "visitor" };

/** List rows in the received order (the server sends the newest first, CA02). */
export function propertyRows(items: PropertyMapItem[]): PropertyRow[] {
  return items.map(({ id, name, municipality, areaHa }) => ({
    id,
    name,
    municipality: municipalityText(municipality),
    area: formatArea(areaHa),
  }));
}

/** What the list column shows: "visitor" never asked the server; "signIn" is a session that ended. */
export function propertyMapView(source: AccountResult<PropertyMapItem[]> | "visitor"): PropertyMapView {
  if (source === "visitor") return { kind: "visitor" };
  if (!source.ok) return { kind: source.reason === "unauthenticated" ? "signIn" : "unavailable" };
  if (source.data.length === 0) return { kind: "empty" };
  return { kind: "list", items: source.data };
}
