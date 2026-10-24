import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ptBR } from "@/i18n/pt-BR";
import type { DoseTableModel, DoseTableRow } from "./simulation-results-model";

export function DoseTable({ table }: { table: DoseTableModel }) {
  return (
    <Table>
      <TableCaption className="sr-only">{ptBR.simulations.results.title}</TableCaption>
      <TableHeader>
        <TableRow>
          {table.columns.map((column) => (
            <TableHead key={column} scope="col" className="whitespace-normal not-first:text-right">
              {column}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {table.rows.map((row) => (
          <DoseTableRowItem key={row.id} row={row} />
        ))}
      </TableBody>
    </Table>
  );
}

function DoseTableRowItem({ row }: { row: DoseTableRow }) {
  return (
    <TableRow>
      <TableHead scope="row" className="font-medium">
        {row.product}
      </TableHead>
      {row.cells.map((cell, index) => (
        <TableCell key={`${row.id}-${index}`} className="text-right tabular-nums">
          {cell}
        </TableCell>
      ))}
    </TableRow>
  );
}
