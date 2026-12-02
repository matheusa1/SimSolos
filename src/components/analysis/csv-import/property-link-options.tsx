import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { isSelected, type LinkedProperty } from "./model/property-link";
import { focusedOptionId } from "./model/property-link-feedback";

type OptionsProps = { options: LinkedProperty[]; linked: LinkedProperty | null; onChoose: (property: LinkedProperty) => void };
type OptionButtonProps = { option: LinkedProperty; selected: boolean; autoFocus: boolean; onChoose: (property: LinkedProperty) => void };

function variantFor(selected: boolean): "default" | "outline" {
  if (selected) return "default";
  return "outline";
}

function SelectedMark({ selected }: { selected: boolean }) {
  if (!selected) return null;
  return <Check aria-hidden="true" />;
}

function OptionButton({ option, selected, autoFocus, onChoose }: OptionButtonProps) {
  return (
    <Button
      type="button"
      variant={variantFor(selected)}
      aria-pressed={selected}
      autoFocus={autoFocus}
      onClick={() => onChoose(option)}
      className="h-auto min-h-10 w-full justify-start py-2 text-left [overflow-wrap:anywhere] whitespace-normal md:min-h-8"
    >
      <SelectedMark selected={selected} />
      {option.name}
    </Button>
  );
}

/** Toggle buttons in a scrollable list; focus starts on the current choice, or the first item. */
export function PropertyLinkOptions({ options, linked, onChoose }: OptionsProps) {
  const focusedId = focusedOptionId(options, linked);
  return (
    <ul
      tabIndex={0}
      aria-label={ptBR.properties.link.listLabel}
      className="flex max-h-48 flex-col gap-2 overflow-y-auto rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {options.map((option) => (
        <li key={option.id}>
          <OptionButton option={option} selected={isSelected(linked, option)} autoFocus={option.id === focusedId} onChoose={onChoose} />
        </li>
      ))}
    </ul>
  );
}
