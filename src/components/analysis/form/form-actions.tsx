import { Eraser, Loader2, Microscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";

const texts = ptBR.analysis.form;

const NOTE_ID = "analysis-form-note";

type FormActionsProps = { isPending: boolean; onReset: () => void };

export function FormActions({ isPending, onReset }: FormActionsProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <SubmitButton isPending={isPending} />
        <Button type="button" variant="outline" onClick={onReset} disabled={isPending} className="h-10 w-full sm:w-auto md:h-8">
          <Eraser aria-hidden="true" />
          {texts.reset}
        </Button>
      </div>
      <p id={NOTE_ID} className="text-xs text-muted-foreground">
        {texts.note}
      </p>
    </div>
  );
}

function SubmitButton({ isPending }: { isPending: boolean }) {
  if (isPending) {
    return (
      <Button type="submit" disabled aria-disabled="true" className="h-10 w-full sm:w-auto md:h-8">
        <Loader2 aria-hidden="true" className="animate-spin" />
        {texts.submitting}
      </Button>
    );
  }

  return (
    <Button type="submit" aria-describedby={NOTE_ID} className="h-10 w-full sm:w-auto md:h-8">
      <Microscope aria-hidden="true" />
      {texts.submit}
    </Button>
  );
}
