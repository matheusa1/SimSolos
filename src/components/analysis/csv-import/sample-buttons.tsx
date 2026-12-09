"use client";

import { useRef } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MAX_SAMPLE_TEXT } from "@/server/sampling/types";
import { ptBR } from "@/i18n/pt-BR";
import type { SampleOption } from "./model/samples-panel-model";
import { AddSampleButton } from "./add-sample-button";
import { NameEditor } from "./name-editor";
import { RemoveSample } from "./remove-sample";
import { ADD_SAMPLE_ID } from "./sample-focus";
import { SampleButton } from "./sample-button";
import type { SamplesView } from "./use-samples-view";

type SampleButtonsProps = {
  options: SampleOption[];
  selectedId: string;
  averageActive: boolean;
  onSelect: (id: string) => void;
  samples: SamplesView;
};

const LABEL_ID = "samples-group-label";

/** Every sample as a button; with the average on none is selected, yet all stay clickable. */
export function SampleButtons({
  options,
  selectedId,
  averageActive,
  onSelect,
  samples,
}: SampleButtonsProps) {
  const addRef = useRef<HTMLButtonElement>(null);
  const current = averageActive ? "" : selectedId;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p id={LABEL_ID} className="text-sm font-medium">
        {ptBR.csvImport.samples.groupLabel}
      </p>
      <RemoveSample
        allowed={samples.canRemoveSample}
        onRemove={samples.removeSample}
        fallbackRef={addRef}
        renderTrigger={(askToRemove) => (
          <div
            role="group"
            aria-labelledby={LABEL_ID}
            className="flex max-h-36 min-w-0 flex-wrap items-start gap-1 overflow-x-hidden overflow-y-auto overscroll-contain p-1"
          >
            {options.map((option) => {
              const selected = option.value === current;
              return (
                <div
                  key={option.value}
                  className="flex min-w-0 items-center gap-0.5"
                >
                  <SampleButton
                    option={option}
                    selected={selected}
                    onSelect={onSelect}
                  />
                  {selected && !averageActive && (
                    <NameEditor
                      key={`${samples.samplingKey}-${option.value}`}
                      id="sample-name"
                      name={option.name}
                      maxLength={MAX_SAMPLE_TEXT}
                      action={ptBR.csvImport.samples.rename.sampleAction}
                      fieldLabel={ptBR.csvImport.samples.rename.sampleField}
                      onRename={(name) =>
                        samples.renameSample(option.value, name)
                      }
                      compact
                    />
                  )}
                  {samples.canRemoveSample && !averageActive && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`${ptBR.csvImport.samples.remove.action}: ${option.name}`}
                      title={`${ptBR.csvImport.samples.remove.action}: ${option.name}`}
                      aria-haspopup="dialog"
                      onClick={() => askToRemove(option)}
                      className="size-10 md:size-7"
                    >
                      <X aria-hidden="true" />
                    </Button>
                  )}
                </div>
              );
            })}
            <AddSampleButton
              ref={addRef}
              id={ADD_SAMPLE_ID}
              compact
              onClick={samples.addSample}
              blockedReason={samples.addBlockedReason}
            />
          </div>
        )}
      />
    </div>
  );
}
