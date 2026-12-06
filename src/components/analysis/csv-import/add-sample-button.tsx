import type { Ref } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";

type Props = { onClick: () => void; id?: string; ref?: Ref<HTMLButtonElement>; className?: string };

export function AddSampleButton({ className, ...props }: Props) {
  return (
    <Button {...props} type="button" variant="outline" className={cn("h-10 min-w-0 md:h-8", className)}>
      <Plus aria-hidden="true" />
      {ptBR.csvImport.samples.add}
    </Button>
  );
}
