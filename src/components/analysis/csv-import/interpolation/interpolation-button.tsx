"use client";

import type { RefObject } from "react";
import { Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import type { SamplesView } from "../use-samples-view";
import { InterpolationDialogLazy } from "./interpolation-dialog-lazy";
import type { InterpolationTarget } from "./model/interpolation-target";
import { useInterpolationButton } from "./use-interpolation-button";

const REASON_ID = "interpolation-disabled-reason";

/** Visible reason for the disabled button, tied to it by aria-describedby. */
function DisabledReason({ reason }: { reason: string | null }) {
  if (!reason) return null;
  return (
    <p id={REASON_ID} className="text-sm text-muted-foreground">
      {reason}
    </p>
  );
}

type HostProps = { target: InterpolationTarget; open: boolean; finalFocusRef: RefObject<HTMLButtonElement | null>; onClose: () => void };

/** Mounted only while open: each opening reloads the property and recomputes from the current samples. */
function DialogHost({ target, open, finalFocusRef, onClose }: HostProps) {
  if (!open) return null;
  return <InterpolationDialogLazy target={target} finalFocusRef={finalFocusRef} onClose={onClose} />;
}

type OpenButtonProps = { target: InterpolationTarget; buttonRef: RefObject<HTMLButtonElement | null>; onOpen: () => void };

/** aria-disabled (not disabled) keeps the button focusable, so its reason is reachable by keyboard. */
function OpenButton({ target, buttonRef, onOpen }: OpenButtonProps) {
  const describedBy = target.disabledReason ? REASON_ID : undefined;
  return (
    <Button
      ref={buttonRef}
      type="button"
      variant="outline"
      aria-disabled={!target.enabled}
      aria-describedby={describedBy}
      onClick={onOpen}
      className="h-10 min-w-0 aria-disabled:opacity-50 md:h-8"
    >
      <Layers aria-hidden="true" />
      {ptBR.interpolation.open}
    </Button>
  );
}

/** "Ver interpolação": only with an account and a linked sampling; enabled once enough plots have a position. */
export function InterpolationButton({ samples }: { samples: SamplesView }) {
  const { target, open, openDialog, close, buttonRef } = useInterpolationButton(samples);
  if (!target) return null;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <OpenButton target={target} buttonRef={buttonRef} onOpen={openDialog} />
      <DisabledReason reason={target.disabledReason} />
      <DialogHost target={target} open={open} finalFocusRef={buttonRef} onClose={close} />
    </div>
  );
}
