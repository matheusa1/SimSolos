"use client";

import { ptBR } from "@/i18n/pt-BR";
import type { SampleOption } from "./model/samples-panel-model";
import { SampleButton } from "./sample-button";

type SampleButtonsProps = {
  options: SampleOption[];
  selectedId: string;
  averageActive: boolean;
  onSelect: (id: string) => void;
};

const LABEL_ID = "samples-group-label";

/** Every sample as a button; with the average on none is selected, yet all stay clickable. */
export function SampleButtons({ options, selectedId, averageActive, onSelect }: SampleButtonsProps) {
  const current = averageActive ? "" : selectedId;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p id={LABEL_ID} className="text-sm font-medium">
        {ptBR.csvImport.samples.groupLabel}
      </p>
      <div
        role="group"
        aria-labelledby={LABEL_ID}
        className="flex max-h-48 min-w-0 flex-wrap gap-2 overflow-x-hidden overflow-y-auto overscroll-contain p-1"
      >
        {options.map((option) => (
          <SampleButton key={option.value} option={option} selected={option.value === current} onSelect={onSelect} />
        ))}
      </div>
    </div>
  );
}
