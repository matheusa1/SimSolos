import { PropertiesEmpty } from "./properties-empty";
import { PropertiesList } from "./properties-list";
import { PropertiesLoadFailure } from "./properties-load-failure";
import type { PropertiesListView } from "./model/list-view";

/** The list page content for each state of the view. */
export function PropertiesListBody({ view }: { view: PropertiesListView }) {
  if (view.kind === "list") return <PropertiesList rows={view.rows} />;
  if (view.kind === "empty") return <PropertiesEmpty />;
  return <PropertiesLoadFailure />;
}
