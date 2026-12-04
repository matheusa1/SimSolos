import { ptBR } from "@/i18n/pt-BR";
import type { PropertyMapItem } from "@/server/properties/property-map-repository";
import type { PropertyMapView } from "./model/map-view";

const NO_ITEMS: PropertyMapItem[] = [];

export function screenItems(view: PropertyMapView): PropertyMapItem[] {
  return view.kind === "list" ? view.items : NO_ITEMS;
}

/** Visitors have no properties to name the screen after (CA12). */
export function screenTitle(view: PropertyMapView): string {
  return view.kind === "visitor" ? ptBR.propertiesMap.visitorTitle : ptBR.propertiesMap.title;
}
