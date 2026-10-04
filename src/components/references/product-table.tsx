import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ptBR } from "@/i18n/pt-BR";
import type { ProductTable as ProductTableData } from "./references-view-model";

export function ProductTable({ table }: { table: ProductTableData }) {
  const headingId = `products-${table.kind}`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h4 id={headingId} className="text-sm font-medium">
        {table.title}
      </h4>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{ptBR.references.parameters.products.productColumn}</TableHead>
            {table.columns.map((column) => (
              <TableHead key={column} className="text-right">
                {column}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="whitespace-normal">{row.label}</TableCell>
              {row.values.map((value, index) => (
                <TableCell key={table.columns[index]} className="text-right tabular-nums">
                  {value}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
