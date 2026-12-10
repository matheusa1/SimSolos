"use client";

import type { ReactNode, RefObject } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { SampleOption } from "./model/samples-panel-model";
import { useRemoveSample } from "./use-remove-sample";

const texts = ptBR.csvImport.samples.remove;

type TriggerProps = {
  sample: SampleOption | undefined;
  allowed: boolean;
  onAsk: (sample: SampleOption) => void;
};

/** Not offered for the only sample, nor while no sample is selected (average on). */
function RemoveTrigger({ sample, allowed, onAsk }: TriggerProps) {
  if (!sample || !allowed) return null;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={`${texts.action}: ${sample.name}`}
      title={`${texts.action}: ${sample.name}`}
      aria-haspopup="dialog"
      onClick={() => onAsk(sample)}
    >
      <X aria-hidden="true" />
    </Button>
  );
}

/** Cancel comes first, so it takes focus when the dialog opens. */
function RemoveFooter({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <DialogFooter>
      <Button
        type="button"
        variant="outline"
        onClick={onCancel}
        className="h-10 md:h-8"
      >
        {texts.cancel}
      </Button>
      <Button
        type="button"
        variant="destructive"
        onClick={onConfirm}
        className="h-10 md:h-8"
      >
        {texts.confirm}
      </Button>
    </DialogFooter>
  );
}

type RemoveSampleProps = {
  sample?: SampleOption;
  allowed: boolean;
  onRemove: (id: string) => void;
  fallbackRef: RefObject<HTMLButtonElement | null>;
  renderTrigger?: (ask: (sample: SampleOption) => void) => ReactNode;
};

export function RemoveSample({
  sample,
  allowed,
  renderTrigger,
  ...options
}: RemoveSampleProps) {
  const { dialog, finalFocus } = useRemoveSample(options);
  return (
    <>
      {renderTrigger ? (
        renderTrigger(dialog.ask)
      ) : (
        <RemoveTrigger sample={sample} allowed={allowed} onAsk={dialog.ask} />
      )}
      <Dialog open={dialog.open} onOpenChange={dialog.setOpen}>
        <DialogContent
          showCloseButton={false}
          finalFocus={finalFocus}
          className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        >
          <DialogHeader>
            <DialogTitle>{texts.title}</DialogTitle>
            <DialogDescription className="wrap-anywhere">
              {fillTemplate(texts.description, { name: dialog.name })}
            </DialogDescription>
          </DialogHeader>
          <RemoveFooter
            onCancel={() => dialog.setOpen(false)}
            onConfirm={dialog.confirm}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
