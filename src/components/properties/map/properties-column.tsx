"use client";

import { LIST_HEADING_ID } from "@/components/properties/list/focus-ids";
import { PropertiesLoadFailure } from "@/components/properties/list/properties-load-failure";
import { Card, CardContent } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import { CreateButton } from "./create-button";
import type { PropertyMapView } from "./model/map-view";
import { PropertyList } from "./property-list";
import { useFocusAfterRecovery } from "./use-focus-after-recovery";
import type { PropertySearch } from "./use-property-search";
import type { PropertySelection } from "./use-property-selection";
import { VisitorInvite } from "./visitor-invite";

const texts = ptBR.properties.list;

type ColumnProps = { view: PropertyMapView; selection: PropertySelection; search: PropertySearch; onCreate: () => void };

function EmptyProperties({ onCreate }: { onCreate: () => void }) {
  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-3">
        <h3 className="text-lg font-semibold wrap-anywhere">{texts.emptyTitle}</h3>
        <p className="text-sm text-muted-foreground">{texts.emptyDescription}</p>
        <CreateButton label={texts.createAction} onClick={onCreate} className="w-full" />
      </CardContent>
    </Card>
  );
}

function ColumnBody({ view, selection, search, onCreate }: ColumnProps) {
  if (view.kind === "list") return <PropertyList selection={selection} search={search} />;
  if (view.kind === "empty") return <EmptyProperties onCreate={onCreate} />;
  return <PropertiesLoadFailure retryLabel={ptBR.propertiesMap.retry} />;
}

/** Right column. The heading outlives the states, so focus sent to it survives a reload. */
function AccountColumn(props: ColumnProps) {
  useFocusAfterRecovery(props.view.kind);
  return (
    <section aria-labelledby={LIST_HEADING_ID} className="flex min-w-0 flex-col gap-3">
      <h2 id={LIST_HEADING_ID} tabIndex={-1} className="sr-only rounded-sm font-semibold focus:not-sr-only focus-visible:ring-3 focus-visible:ring-ring/50">
        {ptBR.propertiesMap.title}
      </h2>
      <ColumnBody {...props} />
    </section>
  );
}

export function PropertiesColumn(props: ColumnProps) {
  if (props.view.kind === "visitor") return <VisitorInvite />;
  return <AccountColumn {...props} />;
}
