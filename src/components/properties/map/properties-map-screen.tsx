"use client";

import { PageHeader } from "@/components/shared/page-header";
import { ptBR } from "@/i18n/pt-BR";
import { CoordinateSearch } from "./coordinate-search";
import { CreateButton } from "./create-button";
import { CreatePropertyDialog } from "./create-property-dialog";
import type { PropertyMapView } from "./model/map-view";
import { PropertiesColumn } from "./properties-column";
import { PropertiesMapLazy } from "./properties-map-lazy";
import { screenItems, screenTitle } from "./screen-content";
import { useMapScreen } from "./use-map-screen";

/** Undefined without a list, so the header renders no actions area. */
function headerActions(view: PropertyMapView, onCreate: () => void) {
  if (view.kind !== "list") return undefined;
  return <CreateButton label={ptBR.propertiesMap.createAction} ariaLabel={ptBR.propertiesMap.createLabel} onClick={onCreate} />;
}

/** Map and properties together: stacked on small screens, side by side from lg (CA02). */
export function PropertiesMapScreen({ view }: { view: PropertyMapView }) {
  const items = screenItems(view);
  const { selection, search, dialog, point, showPoint, message } = useMapScreen(items);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={screenTitle(view)} actions={headerActions(view, dialog.open)} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]">
        <PropertiesMapLazy items={items} selection={selection} point={point} />
        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <PropertiesColumn view={view} selection={selection} search={search} onCreate={dialog.open} />
        </div>
        <CoordinateSearch onPoint={showPoint} />
      </div>
      <p role="status" className="sr-only">{message}</p>
      <CreatePropertyDialog dialog={dialog} />
    </div>
  );
}
