"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { HistoryItemView } from "../model/item-view";
import type { HistoryBoardActions } from "../use-history-board";
import { DeleteConfirmation } from "./delete-confirmation";
import { useDeleteAnalysis } from "./use-delete-analysis";

const texts = ptBR.history.remove;

type DeleteAnalysisDialogProps = {
  item: HistoryItemView;
  dateId: string;
  page: number;
  itemCount: number;
  board: HistoryBoardActions;
};

/** The element the dialog trigger renders as. */
function triggerButton(title: string, dateId: string) {
  return (
    <Button
      variant="destructive"
      aria-label={fillTemplate(texts.label, { title })}
      aria-describedby={dateId}
      className="h-10 md:h-8"
    />
  );
}

export function DeleteAnalysisDialog({ item, dateId, ...options }: DeleteAnalysisDialogProps) {
  const deletion = useDeleteAnalysis({ id: item.id, ...options });
  return (
    <Dialog open={deletion.isOpen} onOpenChange={deletion.changeOpen}>
      <DialogTrigger render={triggerButton(item.title, dateId)}>
        <Trash2 aria-hidden="true" />
        {texts.action}
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DeleteConfirmation item={item} deletion={deletion} />
      </DialogContent>
    </Dialog>
  );
}
