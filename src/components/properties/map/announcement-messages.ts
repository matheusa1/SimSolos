import type { MapPoint } from "@/components/map/map-point";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { PropertyMapItem } from "@/server/properties/property-map-repository";
import { propertyPopup } from "./model/popup";

const texts = ptBR.propertiesMap;

export function selectedMessage(item: PropertyMapItem, wasCreated: boolean): string {
  const popup = propertyPopup(item);
  const lead = fillTemplate(wasCreated ? texts.announce.created : texts.announce.selected, { name: popup.name });
  const labels = texts.popup;
  const details = [
    [labels.municipality, popup.municipality],
    [labels.notes, popup.notes],
    [labels.area, popup.area],
    [labels.samplingCount, popup.samplingCount],
    [labels.positionedPoints, popup.positionedPoints],
    [labels.hectaresPerPoint, popup.hectaresPerPoint],
  ].filter(([, value]) => value !== undefined);
  return [lead, ...details.map(([label, value]) => `${label}: ${value}.`)].join(" ");
}

export function pointMessage({ name, x, y }: MapPoint): string {
  return fillTemplate(texts.announce.point, { name, x: String(x), y: String(y) });
}

export function resultsMessage(count: number): string {
  if (count === 0) return texts.search.noResults;
  if (count === 1) return texts.announce.oneResult;
  return fillTemplate(texts.announce.results, { count: String(count) });
}
