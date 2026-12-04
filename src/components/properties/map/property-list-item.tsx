"use client";

import { Check } from "lucide-react";
import { DeletePropertyDialog } from "@/components/properties/list/delete-property-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import { propertyItemId } from "./item-focus";
import type { PropertyRow } from "./model/map-view";
import type { PropertySelection } from "./use-property-selection";

const texts = ptBR.properties.list;

function SelectedMark({ isSelected }: { isSelected: boolean }) {
  if (!isSelected) return null;
  return <Check aria-hidden="true" className="shrink-0 text-primary" />;
}

type SelectButtonProps = { row: PropertyRow; isSelected: boolean; onSelect: (id: string) => void };

function SelectButton({ row, isSelected, onSelect }: SelectButtonProps) {
  return (
    <Button
      id={propertyItemId(row.id)}
      type="button"
      variant="ghost"
      aria-pressed={isSelected}
      onClick={() => onSelect(row.id)}
      className="h-auto w-full flex-col items-start gap-1 p-2 text-left whitespace-normal"
    >
      <span className="flex w-full justify-between gap-2 text-base font-semibold">
        <span className="min-w-0 wrap-anywhere">{row.name}</span>
        <SelectedMark isSelected={isSelected} />
      </span>
      <span className="text-muted-foreground wrap-anywhere"><span className="sr-only">{texts.municipalityLabel} </span>{row.municipality}</span>
      <span><span className="sr-only">{texts.areaLabel} </span>{row.area}</span>
    </Button>
  );
}

export function PropertyListItem({ row, selection }: { row: PropertyRow; selection: PropertySelection }) {
  const isSelected = selection.selection === row.id;
  return (
    <li>
      <Card size="sm" className={cn(isSelected && "ring-2 ring-primary")}>
        <CardContent className="flex flex-col items-end gap-2">
          <SelectButton row={row} isSelected={isSelected} onSelect={selection.select} />
          <DeletePropertyDialog id={row.id} name={row.name} />
        </CardContent>
      </Card>
    </li>
  );
}
