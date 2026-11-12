import { Pencil, PencilLine } from "lucide-react";
import { ClassBadge } from "@/components/shared/class-badge";
import { PendingValue } from "@/components/shared/pending-value";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ptBR } from "@/i18n/pt-BR";
import type { InterpretationClassRow, InterpretationRuleView } from "./references-view-model";

const { interpretation, editor } = ptBR.references;

type InterpretationRuleBlockProps = { rule: InterpretationRuleView; onEdit: (ruleId: string) => void };

export function InterpretationRuleBlock({ rule, onEdit }: InterpretationRuleBlockProps) {
  const headingId = `interpretation-${rule.id}`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <h3 id={headingId} className="text-sm font-semibold">
              {rule.attributeLabel}
            </h3>
            <CustomizedNote customized={rule.customized} />
          </div>
          <EditRuleButton rule={rule} onEdit={onEdit} />
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-xs">
          <RuleMeta label={interpretation.methodLabel} value={rule.methodLabel} />
          <RuleClayBand label={rule.clayBandLabel} />
          <RuleMeta label={interpretation.unitLabel} value={rule.unitLabel} />
          <RuleMeta label={interpretation.sourcesLabel} value={rule.sources} />
        </dl>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{interpretation.columns.class}</TableHead>
            <TableHead className="text-right">{interpretation.columns.interval}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rule.rows.map((row) => (
            <InterpretationClassTableRow key={row.classKey} row={row} />
          ))}
        </TableBody>
      </Table>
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

function EditRuleButton({ rule, onEdit }: InterpretationRuleBlockProps) {
  if (!rule.editable) return null;
  const handleClick = () => onEdit(rule.id);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-haspopup="dialog"
      aria-label={rule.editLabel}
      onClick={handleClick}
      className="h-10 md:h-7"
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

function RuleClayBand({ label }: { label: string | null }) {
  if (label === null) return null;
  return <RuleMeta label={interpretation.clayBandLabel} value={label} />;
}

function InterpretationClassTableRow({ row }: { row: InterpretationClassRow }) {
  return (
    <TableRow>
      <TableCell className="whitespace-normal">
        <ClassBadge classKey={row.classKey} status={row.status} />
      </TableCell>
      <TableCell className="text-right font-mono text-xs tabular-nums">
        <PendingValue pending={row.pending}>{row.interval}</PendingValue>
      </TableCell>
    </TableRow>
  );
}
