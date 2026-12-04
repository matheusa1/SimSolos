"use client";

import Link from "next/link";
import { PendingStatus } from "@/components/auth/forms/form-status";
import { PendingLabel } from "@/components/history/actions/pending-label";
import { Button, buttonVariants } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { PROPERTIES_ROUTES } from "@/lib/properties-routes";
import { cn } from "@/lib/utils";

const { actions } = ptBR.properties.form;
const CANCEL_CLASS = "h-10 md:h-8";

/** A link back to the list on the page; a button when the host handles cancelling (modal). */
function CancelControl({ isPending, onCancel }: FormActionsProps) {
  if (onCancel) {
    return (
      <Button type="button" variant="outline" onClick={onCancel} disabled={isPending} className={CANCEL_CLASS}>
        {actions.cancel}
      </Button>
    );
  }
  return (
    <Link href={PROPERTIES_ROUTES.list} className={cn(buttonVariants({ variant: "outline" }), CANCEL_CLASS)}>
      {actions.cancel}
    </Link>
  );
}

type FormActionsProps = { isPending: boolean; onCancel?: () => void };

/** Save comes first in the DOM, so Tab follows the stacked layout; from sm Cancel sits on the left. */
export function FormActions({ isPending, onCancel }: FormActionsProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
      <Button type="submit" disabled={isPending} focusableWhenDisabled className="h-10 md:h-8">
        <PendingLabel isPending={isPending} label={actions.save} pendingLabel={actions.saving} />
      </Button>
      <CancelControl isPending={isPending} onCancel={onCancel} />
      <PendingStatus isPending={isPending} message={actions.saving} />
    </div>
  );
}
