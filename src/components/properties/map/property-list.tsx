"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ptBR } from "@/i18n/pt-BR";
import type { PropertyRow } from "./model/map-view";
import { PropertyListItem } from "./property-list-item";
import type { PropertySearch } from "./use-property-search";
import type { PropertySelection } from "./use-property-selection";

const texts = ptBR.propertiesMap;

function SearchField({ query, onChange }: { query: string; onChange: (query: string) => void }) {
  return (
    <div className="relative">
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={query}
        onChange={(event) => onChange(event.currentTarget.value)}
        aria-label={texts.search.label}
        placeholder={texts.search.placeholder}
        className="h-10 pl-8 md:h-8"
      />
    </div>
  );
}

type RowsProps = { rows: PropertyRow[]; selection: PropertySelection };

function Rows({ rows, selection }: RowsProps) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{texts.search.noResults}</p>;
  return (
    <ul aria-label={texts.listLabel} className="flex flex-col gap-3 p-1 lg:max-h-[33rem] lg:overflow-y-auto">
      {rows.map((row) => (
        <PropertyListItem key={row.id} row={row} selection={selection} />
      ))}
    </ul>
  );
}

/** Search field and the cards of the properties (CA02, CA08). */
export function PropertyList({ selection, search }: { selection: PropertySelection; search: PropertySearch }) {
  return (
    <div className="flex flex-col gap-3">
      <SearchField query={search.query} onChange={search.change} />
      <Rows rows={search.rows} selection={selection} />
    </div>
  );
}
