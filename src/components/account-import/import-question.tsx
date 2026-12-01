import { useId } from "react";
import { ChangeFailure } from "@/components/account-data/change-failure";
import { PendingStatus } from "@/components/auth/forms/form-status";
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import { ImportQuestionFooter } from "./import-question-footer";

const texts = ptBR.accountImport;

export type QuestionActions = { onAccept: () => void; onDecline: () => void };

type ImportQuestionProps = QuestionActions & { summary: string; importing: boolean; failure: string | null };

export function ImportQuestion({ summary, importing, failure, onAccept, onDecline }: ImportQuestionProps) {
  const declineNoteId = useId();
  const footer = { importing, failed: failure !== null, declineNoteId, onAccept, onDecline };
  return (
    <>
      <DialogHeader>
        <DialogTitle className="pr-8 leading-snug">{texts.title}</DialogTitle>
      </DialogHeader>
      <QuestionDescription summary={summary} declineNoteId={declineNoteId} />
      <ChangeFailure message={failure} />
      <PendingStatus isPending={importing} message={texts.importing} />
      <ImportQuestionFooter {...footer} />
    </>
  );
}

/** One description for the whole explanation, so it is read when the dialog opens. */
function QuestionDescription({ summary, declineNoteId }: { summary: string; declineNoteId: string }) {
  return (
    <DialogDescription render={<div />} className="flex flex-col gap-4">
      <p>{summary}</p>
      <p>{texts.rulesNote}</p>
      <p id={declineNoteId}>{texts.declineNote}</p>
    </DialogDescription>
  );
}
