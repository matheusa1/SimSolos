import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ptBR } from "@/i18n/pt-BR";
import { calculationRuleRows, mainSourceCitation, type CalculationRuleRow } from "./references-view-model";
import { PendingValue } from "@/components/shared/pending-value";

const { calculation } = ptBR.references;

export function CalculationRulesCard() {
  const rows = calculationRuleRows();

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="calculation-rules-title" className="text-lg font-semibold">
            {calculation.title}
          </h2>
        </CardTitle>
        <CardDescription className="flex flex-col gap-1">
          <p>
            <span className="font-medium">{calculation.mainReferencePrefix}</span>
            {mainSourceCitation()}
          </p>
          <p>{calculation.pendingLegend}</p>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table className="min-w-xl">
          <TableHeader>
            <TableRow>
              <TableHead>{calculation.columns.rule}</TableHead>
              <TableHead>{calculation.columns.formula}</TableHead>
              <TableHead>{calculation.columns.sources}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <CalculationRuleTableRow key={row.id} row={row} />
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function CalculationRuleTableRow({ row }: { row: CalculationRuleRow }) {
  return (
    <TableRow>
      <TableCell className="align-top font-medium whitespace-normal">{row.label}</TableCell>
      <TableCell className="align-top whitespace-normal">
        <div className="flex flex-col gap-1">
          <code className="font-mono text-xs break-words">
            <PendingValue pending={row.pending}>{row.formula}</PendingValue>
          </code>
          <RuleAssumption text={row.assumption} />
        </div>
      </TableCell>
      <TableCell className="align-top text-xs whitespace-normal text-muted-foreground">{row.sources}</TableCell>
    </TableRow>
  );
}

function RuleAssumption({ text }: { text: string | null }) {
  if (text === null) return null;
  return (
    <p className="text-xs text-muted-foreground">
      <span className="font-medium">{ptBR.trace.assumptionLabel}:</span> {text}
    </p>
  );
}
