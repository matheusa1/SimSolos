"use client";

import { PendingStatus } from "@/components/auth/forms/form-status";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { LocalDateTime } from "../local-date-time";
import type { HistoryItemView } from "../model/item-view";
import { ActionFailureNotice } from "./action-failure-notice";
import { PendingLabel } from "./pending-label";
import type { useDeleteAnalysis } from "./use-delete-analysis";

const texts = ptBR.history.remove;

type DeleteConfirmationProps = { item: HistoryItemView; deletion: ReturnType<typeof useDeleteAnalysis> };

export function DeleteConfirmation({ item, deletion }: DeleteConfirmationProps) {
  return (
    <>
      <ConfirmationText item={item} />
      <ActionFailureNotice failure={deletion.failure} />
      <ConfirmationButtons deletion={deletion} />
      <PendingStatus isPending={deletion.isPending} message={texts.submitting} />
    </>
  );
}

function ConfirmationText({ item }: { item: HistoryItemView }) {
  return (
    <DialogHeader>
      <DialogTitle>{texts.title}</DialogTitle>
      <DialogDescription className="wrap-anywhere">
        {fillTemplate(texts.text, { title: item.title })} {ptBR.history.interpretedAt}{" "}
        <LocalDateTime iso={item.interpretedAt} />.
      </DialogDescription>
    </DialogHeader>
  );
}

/** Cancel comes first in the document, so it is what takes focus when the dialog opens. */
function ConfirmationButtons({ deletion }: Pick<DeleteConfirmationProps, "deletion">) {
  const cancel = <Button type="button" variant="outline" disabled={deletion.isPending} className="h-10 md:h-8" />;
  return (
    <DialogFooter>
      <DialogClose render={cancel}>{texts.cancel}</DialogClose>
      <Button variant="destructive" onClick={deletion.confirm} disabled={deletion.isPending} focusableWhenDisabled className="h-10 md:h-8">
        <PendingLabel isPending={deletion.isPending} label={texts.confirm} pendingLabel={texts.submitting} />
      </Button>
    </DialogFooter>
  );
}
