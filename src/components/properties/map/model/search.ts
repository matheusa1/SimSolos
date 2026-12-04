import { normalizeSearchText } from "@/components/analysis/results/results-view-model";
import type { PropertyMapItem } from "@/server/properties/property-map-repository";

/** Properties whose name or municipality contains the query, ignoring case and accents (CA08). */
export function searchProperties(items: PropertyMapItem[], query: string): PropertyMapItem[] {
  const wanted = normalizeSearchText(query);
  const matches = (text: string | null) => text !== null && normalizeSearchText(text).includes(wanted);
  return items.filter(({ name, municipality }) => matches(name) || matches(municipality));
}
