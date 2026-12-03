"use client";

import type { RefObject } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import { InterpolationBody } from "./interpolation-body";
import type { InterpolationTarget } from "./model/interpolation-target";
import { useInterpolationDialog } from "./use-interpolation-dialog";

const texts = ptBR.interpolation;

type DialogProps = {
  target: InterpolationTarget;
  onClose: () => void;
  finalFocusRef?: RefObject<HTMLButtonElement | null>;
};

/** Render only while open: every opening reloads the property and starts from the first element. */
export function InterpolationDialog({ target, onClose, finalFocusRef }: DialogProps) {
  const api = useInterpolationDialog(target);
  const handleOpenChange = (next: boolean) => {
    if (!next) onClose();
  };
  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent finalFocus={finalFocusRef} className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{texts.title}</DialogTitle>
          <DialogDescription className="break-words">{texts.description}</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto">
          <InterpolationBody propertyName={target.linked.name} samples={target.positioned} api={api} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
