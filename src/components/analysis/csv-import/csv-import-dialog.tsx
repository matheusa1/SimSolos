"use client";

import { useCallback, useRef, type RefObject } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { LinkedProperty } from "./model/property-link";
import type { Sample } from "./model/sample-types";
import { WizardContent } from "./wizard-content";

type CsvImportDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (samples: Sample[], linked: LinkedProperty | null, fileName: string | null) => void;
  /** Where focus returns when the dialog closes, since the dialog is not opened by a built-in trigger. */
  finalFocusRef: RefObject<HTMLButtonElement | null>;
};

type CloseHandlerRef = RefObject<(() => void) | null>;

function requestOpenChange(next: boolean, closeRef: CloseHandlerRef, onOpenChange: (open: boolean) => void) {
  if (next || !closeRef.current) onOpenChange(next);
  else closeRef.current();
}

/**
 * Three-step CSV import. The wizard state lives in the content, which unmounts when the dialog closes,
 * so every opening starts from scratch. Closing in any way (X, Esc, backdrop) goes through the wizard:
 * on the final step it delivers the samples, on the other steps it just cancels.
 */
export function CsvImportDialog({ open, onOpenChange, onImport, finalFocusRef }: CsvImportDialogProps) {
  const closeRef = useRef<(() => void) | null>(null);
  const registerClose = useCallback((close: (() => void) | null) => {
    closeRef.current = close;
  }, []);
  return (
    <Dialog open={open} onOpenChange={(next) => requestOpenChange(next, closeRef, onOpenChange)}>
      <DialogContent finalFocus={finalFocusRef} className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-3xl">
        <WizardContent registerClose={registerClose} onClose={() => onOpenChange(false)} onImport={onImport} />
      </DialogContent>
    </Dialog>
  );
}
