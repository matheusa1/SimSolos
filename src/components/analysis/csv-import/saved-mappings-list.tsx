import { BLOCKED_BUTTON_CLASS } from "@/lib/blocked-button-class";
import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import type { SavedMapping } from "./model/saved-mappings";

const texts = ptBR.csvImport.columns.savedMappings;

type ListProps = {
  mappings: readonly SavedMapping[];
  onApply: (mapping: SavedMapping) => void;
  onRemove: (name: string) => void;
  /** Removal is refused while a change is being saved; the button stays focusable. */
  isSaving: boolean;
};

type ItemProps = Omit<ListProps, "mappings"> & { saved: SavedMapping };

function SavedItem({ saved, onApply, onRemove, isSaving }: ItemProps) {
  const params = { name: saved.name };
  return (
    <li className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="min-w-0 text-sm break-words">{saved.name}</span>
      <span className="flex gap-2">
        <Button type="button" variant="outline" className="h-10 md:h-8" aria-label={fillTemplate(texts.applyLabel, params)} onClick={() => onApply(saved)}>
          {texts.apply}
        </Button>
        <Button type="button" variant="destructive" className={cn("h-10 md:h-8", BLOCKED_BUTTON_CLASS)} aria-label={fillTemplate(texts.deleteLabel, params)} onClick={() => onRemove(saved.name)} disabled={isSaving} focusableWhenDisabled>
          {texts.delete}
        </Button>
      </span>
    </li>
  );
}

export function SavedMappingsList({ mappings, ...actions }: ListProps) {
  if (mappings.length === 0) return <p className="text-sm text-muted-foreground">{texts.empty}</p>;
  return (
    <ul className="flex flex-col gap-2">
      {mappings.map((saved) => (
        <SavedItem key={saved.name} saved={saved} {...actions} />
      ))}
    </ul>
  );
}
