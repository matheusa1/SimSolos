import { Disclaimer } from "@/components/shared/disclaimer";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ptBR } from "@/i18n/pt-BR";
import type { ComparisonRow } from "@/server/analysis/interpret-analysis";
import { ClassCell } from "./class-cell";
import { ResultsCardHeader } from "./results-card-header";
import { comparisonRows, type ComparisonRowView } from "./results-view-model";

const texts = ptBR.analysis.results.comparison;

const COMPARISON_TABLE_ID = "results-comparison-table";

export function ComparisonTable({ rows }: { rows: ComparisonRow[] }) {
  const views = comparisonRows(rows);

  return (
    <Card>
      <ResultsCardHeader id="results-comparison-title" title={texts.title} description={texts.description} />
      <CardContent className="flex flex-col gap-4">
        <Table id={COMPARISON_TABLE_ID} aria-labelledby="results-comparison-title" className="min-w-2xl">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">{texts.columns.attribute}</TableHead>
              <TableHead scope="col">{texts.columns.before}</TableHead>
              <TableHead scope="col">{texts.columns.beforeClass}</TableHead>
              <TableHead scope="col">{texts.columns.after}</TableHead>
              <TableHead scope="col">{texts.columns.afterClass}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {views.map((row) => (
              <ComparisonTableRow key={row.attribute} row={row} />
            ))}
          </TableBody>
        </Table>
        <Disclaimer kind="scenario" />
      </CardContent>
    </Card>
  );
}

function ComparisonTableRow({ row }: { row: ComparisonRowView }) {
  return (
    <TableRow>
      <TableHead scope="row" className="font-medium whitespace-normal">
        {row.label}
      </TableHead>
      <TableCell className="tabular-nums">{row.before}</TableCell>
      <TableCell>
        <ClassCell classRef={row.beforeClass} />
      </TableCell>
      <TableCell className="tabular-nums">{row.after}</TableCell>
      <TableCell>
        <ClassCell classRef={row.afterClass} />
      </TableCell>
    </TableRow>
  );
}
