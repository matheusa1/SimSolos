import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ptBR } from "@/i18n/pt-BR";
import type { FileDropzoneState } from "./use-file-dropzone";

const texts = ptBR.csvImport.file;

const LABEL_CLASS =
  "flex cursor-pointer flex-col items-center gap-3 rounded-lg border border-dashed border-input p-4 transition-colors has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50";

function DropzoneText({ active }: { active: boolean }) {
  if (active) return <span className="text-center text-sm">{texts.dropzoneActive}</span>;
  return <span className="text-center text-sm text-muted-foreground">{texts.dropzone}</span>;
}

/** A real `<label>` over a visually hidden file input: keyboard and screen readers work natively. */
export function DropzoneLabel({ zone }: { zone: FileDropzoneState }) {
  return (
    <label {...zone.labelHandlers} className={cn(LABEL_CLASS, zone.dragging && "border-primary bg-muted")}>
      <DropzoneText active={zone.dragging} />
      <span className={cn(buttonVariants({ variant: "outline" }), "h-10 md:h-8")}>{texts.chooseButton}</span>
      <input
        type="file"
        accept=".csv,text/csv"
        aria-label={texts.inputLabel}
        onChange={zone.handleChange}
        className="sr-only"
      />
    </label>
  );
}
