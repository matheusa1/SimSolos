import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ptBR } from "@/i18n/pt-BR";
import type { SaveMappingForm } from "./use-save-mapping-form";

const texts = ptBR.csvImport.finish.saveMapping;

type FieldProps = { form: SaveMappingForm; describedBy: string | undefined };

export function MappingNameField({ form, describedBy }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="csv-mapping-name">{texts.nameLabel}</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="csv-mapping-name"
          value={form.name}
          onChange={(event) => form.changeName(event.target.value)}
          aria-invalid={form.status === "empty"}
          aria-describedby={describedBy}
          className="h-10 md:h-8"
        />
        <Button type="submit" variant="outline" className="h-10 md:h-8">
          {texts.save}
        </Button>
      </div>
    </div>
  );
}
