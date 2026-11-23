"use client";

import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";

const texts = ptBR.csvImport.samples.replaceConfirm;

type ReplaceSamplesDialogProps = {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** The import dialog that opened this one is already gone, so focus goes to the header button. */
  finalFocusRef: RefObject<HTMLButtonElement | null>;
};

/** Asks before a new import replaces the current sampling; closing in any way keeps the current one. */
export function ReplaceSamplesDialog({ open, onConfirm, onCancel, finalFocusRef }: ReplaceSamplesDialogProps) {
  const handleOpenChange = (next: boolean) => {
    if (!next) onCancel();
  };
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent finalFocus={finalFocusRef}>
        <DialogHeader>
          <DialogTitle>{texts.title}</DialogTitle>
          <DialogDescription>{texts.description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} className="h-10 md:h-8">
            {texts.cancel}
          </Button>
          <Button type="button" onClick={onConfirm} className="h-10 md:h-8">
            {texts.replace}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
