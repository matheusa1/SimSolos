import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import { BLOCKED_BUTTON_CLASS } from "@/lib/blocked-button-class";
import { cn } from "@/lib/utils";
import { acceptLabel } from "./model/offer-step";
import type { QuestionActions } from "./import-question";

const texts = ptBR.accountImport;
const BUTTON_CLASS = cn("h-10 md:h-8", BLOCKED_BUTTON_CLASS);

type FooterProps = QuestionActions & { importing: boolean; failed: boolean; declineNoteId: string };

/** While importing both buttons are blocked but stay focusable, so keyboard focus is not lost. */
export function ImportQuestionFooter({ importing, failed, declineNoteId, onAccept, onDecline }: FooterProps) {
  return (
    <DialogFooter>
      <DeclineButton blocked={importing} describedBy={declineNoteId} onDecline={onDecline} />
      <Button type="button" onClick={onAccept} disabled={importing} focusableWhenDisabled className={BUTTON_CLASS}>
        <ImportSpinner importing={importing} />
        {acceptLabel({ importing, failed })}
      </Button>
    </DialogFooter>
  );
}

type DeclineButtonProps = { blocked: boolean; describedBy: string; onDecline: () => void };

/** Described by the note saying the refusal is permanent. */
function DeclineButton({ blocked, describedBy, onDecline }: DeclineButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onDecline}
      disabled={blocked}
      focusableWhenDisabled
      aria-describedby={describedBy}
      className={BUTTON_CLASS}
    >
      {texts.decline}
    </Button>
  );
}

function ImportSpinner({ importing }: { importing: boolean }) {
  if (!importing) return null;
  return <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />;
}
