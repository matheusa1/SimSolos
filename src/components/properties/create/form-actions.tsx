"use client";

import Link from "next/link";
import { PendingStatus } from "@/components/auth/forms/form-status";
import { PendingLabel } from "@/components/history/actions/pending-label";
import { Button, buttonVariants } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { PROPERTIES_ROUTES } from "@/lib/properties-routes";
import { cn } from "@/lib/utils";

const { actions } = ptBR.properties.form;

/** Save comes first in the DOM, so Tab follows the stacked layout; from sm Cancel sits on the left. */
export function FormActions({ isPending }: { isPending: boolean }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
      <Button type="submit" disabled={isPending} focusableWhenDisabled className="h-10 md:h-8">
        <PendingLabel isPending={isPending} label={actions.save} pendingLabel={actions.saving} />
      </Button>
      <Link href={PROPERTIES_ROUTES.list} className={cn(buttonVariants({ variant: "outline" }), "h-10 md:h-8")}>
        {actions.cancel}
      </Link>
      <PendingStatus isPending={isPending} message={actions.saving} />
    </div>
  );
}
