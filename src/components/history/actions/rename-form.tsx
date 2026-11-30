"use client";

import { FormStatus } from "@/components/auth/forms/form-status";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { HistoryItemView } from "../model/item-view";
import type { HistoryBoardActions } from "../use-history-board";
import { ActionFailureNotice } from "./action-failure-notice";
import { PendingLabel } from "./pending-label";
import { RenameField } from "./rename-field";
import { useRenameAnalysis } from "./use-rename-analysis";

const texts = ptBR.history.rename;

export type RenameFormProps = {
  item: HistoryItemView;
  board: HistoryBoardActions;
  isPending: boolean;
  onPendingChange: (isPending: boolean) => void;
  onClose: () => void;
};

export function RenameForm(props: RenameFormProps) {
  const { item, onClose } = props;
  const fieldId = `history-name-${item.id}`;
  const form = useRenameAnalysis({ fieldId, ...props });
  return (
    <form
      noValidate
      onSubmit={form.submit}
      aria-label={fillTemplate(texts.formLabel, { title: item.title })}
      className="flex flex-col gap-3 border-t border-border pt-3"
    >
      <ActionFailureNotice failure={form.failure} />
      <RenameField id={fieldId} value={form.name} onValueChange={form.setName} error={form.fieldError} isPending={form.isPending} />
      <RenameButtons isPending={form.isPending} onCancel={onClose} />
      <FormStatus isPending={form.isPending} message={texts.submitting} errorAnnouncement={form.errorAnnouncement} />
    </form>
  );
}

function RenameButtons({ isPending, onCancel }: { isPending: boolean; onCancel: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="submit" disabled={isPending} focusableWhenDisabled className="h-10 md:h-8">
        <PendingLabel isPending={isPending} label={texts.submit} pendingLabel={texts.submitting} />
      </Button>
      <Button type="button" variant="outline" onClick={onCancel} disabled={isPending} className="h-10 md:h-8">
        {texts.cancel}
      </Button>
    </div>
  );
}
