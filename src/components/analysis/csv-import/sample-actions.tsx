"use client";

import { useRef } from "react";
import { ptBR } from "@/i18n/pt-BR";
import { MAX_SAMPLE_TEXT } from "@/server/sampling/types";
import { AddSampleButton } from "./add-sample-button";
import type { SampleOption, SamplesPanelModel } from "./model/samples-panel-model";
import { NameEditor } from "./name-editor";
import { RemoveSample } from "./remove-sample";
import { ADD_SAMPLE_ID } from "./sample-focus";
import type { SamplesView } from "./use-samples-view";

const texts = ptBR.csvImport.samples.rename;

type RenameProps = { samplingKey: number; sample: SampleOption | undefined; onRename: SamplesView["renameSample"] };

function RenameSample({ samplingKey, sample, onRename }: RenameProps) {
  if (!sample) return null;
  return (
    <NameEditor
      key={`${samplingKey}-${sample.value}`}
      id="sample-name"
      name={sample.name}
      maxLength={MAX_SAMPLE_TEXT}
      action={texts.sampleAction}
      fieldLabel={texts.sampleField}
      onRename={(name) => onRename(sample.value, name)}
    />
  );
}

/** Add, rename and remove; the last two act on the selected sample, so the average hides them. */
export function SampleActions({ model, samples }: { model: SamplesPanelModel; samples: SamplesView }) {
  const addRef = useRef<HTMLButtonElement>(null);
  const selectedId = model.average.active ? null : model.selectedId;
  const selected = model.options.find((option) => option.value === selectedId);
  return (
    <div className="flex min-w-0 flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap">
      <AddSampleButton ref={addRef} id={ADD_SAMPLE_ID} onClick={samples.addSample} blockedReason={samples.addBlockedReason} />
      <RenameSample samplingKey={samples.samplingKey} sample={selected} onRename={samples.renameSample} />
      <RemoveSample sample={selected} allowed={samples.canRemoveSample} onRemove={samples.removeSample} fallbackRef={addRef} />
    </div>
  );
}
