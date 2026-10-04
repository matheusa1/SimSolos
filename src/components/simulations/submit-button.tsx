import { Calculator, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";

const texts = ptBR.simulations;

export function SubmitButton({ isPending }: { isPending: boolean }) {
  if (isPending) {
    return (
      <Button type="submit" disabled aria-disabled="true" className="h-10 w-full sm:w-auto md:h-8">
        <Loader2 aria-hidden="true" className="animate-spin" />
        {texts.submitting}
      </Button>
    );
  }

  return (
    <Button type="submit" className="h-10 w-full sm:w-auto md:h-8">
      <Calculator aria-hidden="true" />
      {texts.submit}
    </Button>
  );
}
