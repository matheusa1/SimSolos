import { RotateCcw } from "lucide-react";
import { BLOCKED_BUTTON_CLASS } from "@/lib/blocked-button-class";
import { ChangeFailure } from "@/components/account-data/change-failure";
import { PendingStatus } from "@/components/auth/forms/form-status";
import { PendingLabel } from "@/components/history/actions/pending-label";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import type { TableEditorState } from "./use-interpretation-tables";

const texts = ptBR.references.editor;
const { saving } = ptBR.accountData;
const BUTTON_CLASS = cn("h-10 md:h-8", BLOCKED_BUTTON_CLASS);

/** Why the save failed, the actions of the dialog and the announcement of a save in progress (CA23). */
export function RuleEditorFooter({ editor }: { editor: TableEditorState }) {
  return (
    <>
      <ChangeFailure message={editor.failure} />
      <DialogFooter className="sm:justify-between">
        <RestoreTableButton editor={editor} />
        <ConfirmationButtons editor={editor} />
      </DialogFooter>
      <PendingStatus isPending={editor.isSaving} message={saving} />
    </>
  );
}

function RestoreTableButton({ editor }: { editor: TableEditorState }) {
  return (
    <Button type="button" variant="ghost" onClick={editor.restore} disabled={editor.isSaving} focusableWhenDisabled className={BUTTON_CLASS}>
      <RotateCcw aria-hidden="true" />
      {texts.restoreRule}
    </Button>
  );
}

/** Buttons stay focusable while saving, which refuses a repeated submit without losing focus. */
function ConfirmationButtons({ editor }: { editor: TableEditorState }) {
  const { isSaving, close } = editor;
  return (
    <div className="flex flex-col-reverse gap-2 sm:flex-row">
      <Button type="button" variant="outline" onClick={close} disabled={isSaving} focusableWhenDisabled className={BUTTON_CLASS}>
        {texts.cancel}
      </Button>
      <Button type="submit" disabled={isSaving} focusableWhenDisabled className={BUTTON_CLASS}>
        <PendingLabel isPending={isSaving} label={texts.save} pendingLabel={saving} />
      </Button>
    </div>
  );
}
