import { CreatePropertyLink } from "./create-property-link";
import type { PropertiesListView } from "./model/list-view";

/** The header action; with no list there is nothing to add to, or the empty state has its own button. */
export function PropertiesPageActions({ view }: { view: PropertiesListView }) {
  if (view.kind !== "list") return null;
  return <CreatePropertyLink />;
}
