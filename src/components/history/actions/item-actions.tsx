"use client";

import type { RefObject } from "react";
import { ArrowUpRight, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { HistoryLink } from "../history-link";
import type { HistoryItemView } from "../model/item-view";
import type { HistoryBoardActions } from "../use-history-board";
import { DeleteAnalysisDialog } from "./delete-analysis-dialog";
import { RenameForm, type RenameFormProps } from "./rename-form";
import { useRenameToggle } from "./use-rename-toggle";

const texts = ptBR.history;

type ItemActionsProps = {
  item: HistoryItemView;
  dateId: string;
  page: number;
  itemCount: number;
  board: HistoryBoardActions;
};

/** A sampling opens and is deleted, but has no name to change. */
export function ItemActions(props: ItemActionsProps) {
  if (props.item.kind === "sampling") return <SamplingActions {...props} />;
  return <AnalysisActions {...props} />;
}

function SamplingActions({ item, dateId, board, ...position }: ItemActionsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <OpenLink item={item} dateId={dateId} />
      <DeleteAnalysisDialog item={item} dateId={dateId} board={board} {...position} />
    </div>
  );
}

/** Each control names its analysis and is described by its date, which tells equal titles apart. */
function AnalysisActions({ item, dateId, board, ...position }: ItemActionsProps) {
  const { isOpen, isPending, setPending, buttonRef, toggle, close } = useRenameToggle();
  const formId = `history-item-rename-${item.id}`;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <OpenLink item={item} dateId={dateId} />
        <RenameButton {...{ buttonRef, isOpen, isPending, formId, dateId }} onClick={toggle} title={item.title} />
        <DeleteAnalysisDialog item={item} dateId={dateId} board={board} {...position} />
      </div>
      <div id={formId} className="empty:hidden">
        <RenameSlot {...{ isOpen, isPending, item, board }} onPendingChange={setPending} onClose={close} />
      </div>
    </>
  );
}

function OpenLink({ item, dateId }: Pick<ItemActionsProps, "item" | "dateId">) {
  const label = fillTemplate(texts.open.label, { title: item.title });
  return (
    <HistoryLink href={item.openHref} aria-label={label} aria-describedby={dateId}>
      <ArrowUpRight aria-hidden="true" />
      {texts.open.action}
    </HistoryLink>
  );
}

type RenameButtonProps = {
  buttonRef: RefObject<HTMLButtonElement | null>;
  onClick: () => void;
  isOpen: boolean;
  isPending: boolean;
  formId: string;
  title: string;
  dateId: string;
};

function RenameButton({ buttonRef, onClick, isOpen, isPending, formId, title, dateId }: RenameButtonProps) {
  return (
    <Button
      ref={buttonRef}
      variant="outline"
      onClick={onClick}
      disabled={isPending}
      focusableWhenDisabled
      aria-expanded={isOpen}
      aria-controls={formId}
      aria-label={fillTemplate(texts.rename.label, { title })}
      aria-describedby={dateId}
      className="h-10 md:h-8"
    >
      <Pencil aria-hidden="true" />
      {texts.rename.action}
    </Button>
  );
}

type RenameSlotProps = RenameFormProps & { isOpen: boolean };

function RenameSlot({ isOpen, ...formProps }: RenameSlotProps) {
  if (!isOpen) return null;
  return <RenameForm {...formProps} />;
}
