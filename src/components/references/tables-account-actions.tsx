import { RotateCcw } from "lucide-react";
import { AvailabilityStatus } from "@/components/account-data/availability-status";
import { BLOCKED_BUTTON_CLASS } from "@/lib/blocked-button-class";
import { ChangeFailure } from "@/components/account-data/change-failure";
import { PendingStatus } from "@/components/auth/forms/form-status";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import type { InterpretationTablesState } from "./use-interpretation-tables";

/** State of the active source above the tables, with "Restaurar todos" and why it failed (CA20, CA23). */
export function TablesAccountActions({ state }: { state: InterpretationTablesState }) {
  return (
    <>
      <AvailabilityStatus notice={state.availabilityNotice} />
      <RestoreAllAction visible={state.hasCustomized} blocked={state.isEditingBlocked} onRestore={state.restoreAll} />
      <ChangeFailure message={state.restoreAllFailure} />
      <p role="status" className="text-sm empty:sr-only">
        {state.restoreAllAnnouncement}
      </p>
      <PendingStatus isPending={state.isRestoringAll} message={ptBR.accountData.saving} />
    </>
  );
}

type RestoreAllActionProps = { visible: boolean; blocked: boolean; onRestore: () => void };

function RestoreAllAction({ visible, blocked, onRestore }: RestoreAllActionProps) {
  if (!visible) return null;
  return (
    <div className="flex sm:justify-end">
      <Button
        type="button"
        variant="outline"
        onClick={onRestore}
        disabled={blocked}
        focusableWhenDisabled
        className={cn("h-10 w-full sm:w-auto md:h-8", BLOCKED_BUTTON_CLASS)}
      >
        <RotateCcw aria-hidden="true" />
        {ptBR.references.editor.restoreAll}
      </Button>
    </div>
  );
}
