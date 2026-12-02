import { ResultMessage } from "@/components/auth/forms/form-feedback";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";

const texts = ptBR.accountImport;

/** The message takes focus, which announces it. */
export function ImportResult({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle className="pr-8 leading-snug">{texts.doneTitle}</DialogTitle>
      </DialogHeader>
      <ResultMessage message={message} />
      <DialogFooter>
        <Button type="button" onClick={onClose} className="h-10 md:h-8">
          {texts.done}
        </Button>
      </DialogFooter>
    </>
  );
}
