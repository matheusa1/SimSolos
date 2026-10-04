"use client";

import { useId, type ChangeEvent } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ptBR } from "@/i18n/pt-BR";

const texts = ptBR.analysis.results.classification;

export type AttributeSearchProps = {
  value: string;
  onChange: (value: string) => void;
  controlsId: string;
};

export function AttributeSearch({ value, onChange, controlsId }: AttributeSearchProps) {
  const inputId = useId();
  const hintId = useId();
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value);

  return (
    <div role="search" className="flex flex-col gap-1.5 sm:max-w-xs">
      <Label htmlFor={inputId}>{texts.searchLabel}</Label>
      <Input
        id={inputId}
        type="search"
        value={value}
        onChange={handleChange}
        placeholder={texts.searchPlaceholder}
        aria-describedby={hintId}
        aria-controls={controlsId}
        autoComplete="off"
        className="h-11 md:h-8"
      />
      <p id={hintId} className="text-xs text-muted-foreground">
        {texts.searchHint}
      </p>
    </div>
  );
}
