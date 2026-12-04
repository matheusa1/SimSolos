import type { Ref } from "react";
import { BLOCKED_BUTTON_CLASS } from "@/lib/blocked-button-class";
import { PendingLabel } from "@/components/history/actions/pending-label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import type { SaveMappingForm } from "./use-save-mapping-form";

const texts = ptBR.csvImport.finish.saveMapping;

type FieldProps = { form: SaveMappingForm; nameRef: Ref<HTMLInputElement>; describedBy: string | undefined };

/** Focus returns here after the replace question is answered. */
export function MappingNameField({ form, nameRef, describedBy }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="csv-mapping-name">{texts.nameLabel}</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="csv-mapping-name"
          ref={nameRef}
          value={form.name}
          onChange={(event) => form.changeName(event.target.value)}
          aria-invalid={form.status === "empty"}
          aria-describedby={describedBy}
          className="h-10 md:h-8"
        />
        <SaveButton isSaving={form.isSaving} blocked={form.isSaveBlocked} />
      </div>
    </div>
  );
}

/** Stays focusable while blocked (saving, or templates not loaded), refusing a submit without losing focus. */
function SaveButton({ isSaving, blocked }: { isSaving: boolean; blocked: boolean }) {
  return (
    <Button type="submit" variant="outline" disabled={blocked} focusableWhenDisabled className={cn("h-10 md:h-8", BLOCKED_BUTTON_CLASS)}>
      <PendingLabel isPending={isSaving} label={texts.save} pendingLabel={ptBR.accountData.saving} />
    </Button>
  );
}
