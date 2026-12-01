import { Pencil, PencilLine } from "lucide-react";
import { BLOCKED_BUTTON_CLASS } from "@/lib/blocked-button-class";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import type { AttributeKey } from "@/reference-data";
import { InterpretationMatrix } from "./interpretation-matrix";
import type { InterpretationTableView } from "./references-view-model";

const { interpretation, editor } = ptBR.references;

type InterpretationRuleBlockProps = {
  table: InterpretationTableView;
  onEdit: (attribute: AttributeKey) => void;
  /** Editing is refused while the active source is unknown or saving; the button stays focusable. */
  blocked: boolean;
};

/** All rules of one attribute; split by clay band it takes the full width of the grid. */
export function InterpretationRuleBlock({ table, onEdit, blocked }: InterpretationRuleBlockProps) {
  const headingId = `interpretation-${table.id}`;

  return (
    <section
      aria-labelledby={headingId}
      data-wide={table.byClayBand}
      className="flex flex-col gap-3 rounded-lg border border-border p-3 data-[wide=true]:lg:col-span-2"
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <h3 id={headingId} className="text-sm font-semibold">
              {table.attributeLabel}
            </h3>
            <CustomizedNote customized={table.customized} />
          </div>
          <EditTableButton table={table} onEdit={onEdit} blocked={blocked} />
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-xs">
          <RuleMeta label={interpretation.methodLabel} value={table.methodLabel} />
          <RuleMeta label={interpretation.unitLabel} value={table.unitLabel} />
          <RuleMeta label={interpretation.sourcesLabel} value={table.sources} />
        </dl>
      </div>
      <InterpretationMatrix table={table} />
    </section>
  );
}

function CustomizedNote({ customized }: { customized: boolean }) {
  if (!customized) return null;
  return (
    <p className="flex items-center gap-1 text-xs font-medium text-primary">
      <PencilLine aria-hidden="true" className="size-3.5" />
      {editor.customized}
    </p>
  );
}

function EditTableButton({ table, onEdit, blocked }: InterpretationRuleBlockProps) {
  if (!table.editable) return null;
  const handleClick = () => onEdit(table.id);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-haspopup="dialog"
      aria-label={table.editLabel}
      onClick={handleClick}
      disabled={blocked}
      focusableWhenDisabled
      className={cn("h-10 md:h-7", BLOCKED_BUTTON_CLASS)}
    >
      <Pencil aria-hidden="true" />
      {editor.open}
    </Button>
  );
}

function RuleMeta({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="font-medium text-muted-foreground">{label}</dt>
      <dd className="break-words">{value}</dd>
    </>
  );
}
