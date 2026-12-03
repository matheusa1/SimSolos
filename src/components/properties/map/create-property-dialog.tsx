"use client";

import { CreatePropertyForm } from "@/components/properties/create/create-property-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import type { CreateDialog } from "./use-create-dialog";

const texts = ptBR.properties.form;

export function CreatePropertyDialog({ dialog }: { dialog: CreateDialog }) {
  return (
    <Dialog open={dialog.isOpen} onOpenChange={dialog.changeOpen}>
      <DialogContent
        closeBlocked={dialog.isPending}
        finalFocus={dialog.finalFocus}
        className="max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-5xl"
      >
        <DialogHeader className="pr-8">
          <DialogTitle>{texts.title}</DialogTitle>
          <DialogDescription>{texts.description}</DialogDescription>
        </DialogHeader>
        <CreatePropertyForm onCreated={dialog.complete} onCancel={dialog.close} onPendingChange={dialog.setPending} />
      </DialogContent>
    </Dialog>
  );
}
