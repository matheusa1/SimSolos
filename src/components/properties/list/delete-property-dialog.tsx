"use client";

import type { Ref } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { DeleteConfirmation } from "./delete-confirmation";
import { useDeleteProperty } from "./use-delete-property";

const texts = ptBR.properties.list;

/** The trigger's accessible name carries the property name, so rows are told apart. */
function triggerButton(name: string, ref: Ref<HTMLButtonElement>) {
  return <Button ref={ref} variant="destructive" aria-label={fillTemplate(texts.deleteLabel, { name })} className="h-10 md:h-8" />;
}

export function DeletePropertyDialog({ id, name }: { id: string; name: string }) {
  const deletion = useDeleteProperty(id);
  return (
    <Dialog open={deletion.isOpen} onOpenChange={deletion.changeOpen}>
      <DialogTrigger render={triggerButton(name, deletion.triggerRef)}>
        <Trash2 aria-hidden="true" />
        {texts.deleteAction}
      </DialogTrigger>
      <DialogContent showCloseButton={false} finalFocus={deletion.finalFocus} className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DeleteConfirmation name={name} deletion={deletion} />
      </DialogContent>
    </Dialog>
  );
}
