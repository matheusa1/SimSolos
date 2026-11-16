import { ClassBadge } from "@/components/shared/class-badge";
import { PendingValue } from "@/components/shared/pending-value";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ptBR } from "@/i18n/pt-BR";
import type { InterpretationClassRow, InterpretationColumn, InterpretationTableView } from "./references-view-model";

const { interpretation } = ptBR.references;

/** Classes down the side, one interval column per rule (per clay band when the attribute is split). */
export function InterpretationMatrix({ table }: { table: InterpretationTableView }) {
  return (
    <Table>
      <TableHeader>
        <MatrixHeader table={table} />
      </TableHeader>
      <TableBody>
        {table.rows.map((row) => (
          <ClassRow key={row.classKey} row={row} />
        ))}
      </TableBody>
    </Table>
  );
}

function MatrixHeader({ table }: { table: InterpretationTableView }) {
  if (!table.byClayBand) {
    return (
      <TableRow>
        <TableHead scope="col">{interpretation.columns.class}</TableHead>
        <TableHead scope="col" className="text-right">
          {interpretation.columns.interval}
        </TableHead>
      </TableRow>
    );
  }
  return <ClayBandHeader columns={table.columns} />;
}

function ClayBandHeader({ columns }: { columns: InterpretationColumn[] }) {
  return (
    <>
      <TableRow>
        <TableHead scope="col" rowSpan={2} className="align-bottom">
          {interpretation.columns.class}
        </TableHead>
        <TableHead scope="colgroup" colSpan={columns.length} className="text-left sm:text-center">
          {interpretation.columns.clayBand}
        </TableHead>
      </TableRow>
      <TableRow>
        {columns.map((column) => (
          <TableHead key={column.ruleId} scope="col" className="text-right">
            {column.label}
          </TableHead>
        ))}
      </TableRow>
    </>
  );
}

function ClassRow({ row }: { row: InterpretationClassRow }) {
  return (
    <TableRow>
      <TableCell>
        <ClassBadge classKey={row.classKey} status={row.status} />
      </TableCell>
      {row.cells.map((cell, index) => (
        <TableCell key={index} className="text-right font-mono text-xs tabular-nums">
          <PendingValue pending={cell.pending}>{cell.interval}</PendingValue>
        </TableCell>
      ))}
    </TableRow>
  );
}
