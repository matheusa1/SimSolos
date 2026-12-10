"use client";

import { useRef, useState } from "react";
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
  const listRef = useRef<HTMLDivElement>(null);
  const [renamePopoverOffset, setRenamePopoverOffset] = useState(6);
  const current = averageActive ? "" : selectedId;
  const prepareRenamePopover = (id: string) => {
    const list = listRef.current;
    const selectedItem = list
      ? Array.from(list.children).find(
          (child) => child.getAttribute("data-sample-id") === id,
        )
      : null;
    if (!list || !selectedItem) {
      setRenamePopoverOffset(6);
      return;
    }
    setRenamePopoverOffset(
      Math.max(
        6,
        Math.ceil(
          list.getBoundingClientRect().bottom -
            selectedItem.getBoundingClientRect().bottom +
            6,
        ),
      ),
    );
  };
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
            ref={listRef}
            className="flex max-h-36 min-w-0 flex-wrap items-start gap-1 overflow-x-hidden overflow-y-auto overscroll-contain p-1"
          >
            {options.map((option) => {
              const selected = option.value === current;
              return (
                <div
                  key={option.value}
                  data-sample-id={option.value}
                  className={
                    selected
                      ? "flex min-w-0 items-center gap-1 rounded-md bg-primary px-1 text-primary-foreground"
                      : "flex min-w-0 items-center"
                  }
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
                      onPrimary
                      popoverOffset={renamePopoverOffset}
                      onOpenEditor={() => prepareRenamePopover(option.value)}
                    />
                  )}
                  {selected && samples.canRemoveSample && !averageActive && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`${ptBR.csvImport.samples.remove.action}: ${option.name}`}
                      title={`${ptBR.csvImport.samples.remove.action}: ${option.name}`}
                      aria-haspopup="dialog"
                      onClick={() => askToRemove(option)}
                      className="size-8 shrink-0 px-0 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground md:size-7"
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
