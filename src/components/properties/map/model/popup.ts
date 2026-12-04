import { ptBR } from "@/i18n/pt-BR";
import type { PropertyMapItem } from "@/server/properties/property-map-repository";
import { formatArea, municipalityText } from "./format-area";

export type PropertyPopup = {
  name: string;
  municipality: string;
  notes?: string;
  area: string;
  samplingCount: number;
  positionedPoints: number;
  hectaresPerPoint: string;
};

function hectaresPerPoint({ areaHa, positionedPoints }: PropertyMapItem): string {
  if (positionedPoints === 0) return ptBR.propertiesMap.popup.notAvailable;
  return formatArea(areaHa / positionedPoints);
}

/** Content of the selected property's popup (CA05, CA06). */
export function propertyPopup(item: PropertyMapItem): PropertyPopup {
  return {
    name: item.name,
    municipality: municipalityText(item.municipality),
    ...(item.notes ? { notes: item.notes } : {}),
    area: formatArea(item.areaHa),
    samplingCount: item.samplingCount,
    positionedPoints: item.positionedPoints,
    hectaresPerPoint: hectaresPerPoint(item),
  };
}
