"use client";

import { useRef } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ImportResult } from "./import-result";
import { ImportQuestion, type QuestionActions } from "./import-question";
import type { OfferStep } from "./model/import-offer";
import { isImporting } from "./model/offer-step";
import { useImportOffer } from "./use-import-offer";

/** Asks a registered user whether to copy this browser's data into the account (CA21). Mounted once, in the root layout. */
export function AccountImportDialog() {
  const { open, step, accept, decline, dismiss } = useImportOffer();
  // Focus starts on the dialog itself: it opens on its own, and a stray Enter must not answer it.
  const popupRef = useRef<HTMLDivElement>(null);
  const handleOpenChange = (next: boolean) => {
    if (!next) dismiss();
  };
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        ref={popupRef}
        initialFocus={popupRef}
        closeBlocked={isImporting(step)}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md"
      >
        <ImportStep step={step} onAccept={accept} onDecline={decline} onClose={dismiss} />
      </DialogContent>
    </Dialog>
  );
}

type ImportStepProps = QuestionActions & { step: OfferStep | null; onClose: () => void };

function ImportStep({ step, onClose, ...actions }: ImportStepProps) {
  if (step === null) return null;
  if (step.kind === "imported") return <ImportResult message={step.message} onClose={onClose} />;
  return <ImportQuestion {...step} {...actions} />;
}
