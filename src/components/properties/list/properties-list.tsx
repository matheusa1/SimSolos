import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ptBR } from "@/i18n/pt-BR";
import { DeletePropertyDialog } from "./delete-property-dialog";
import { LIST_HEADING_ID } from "./focus-ids";
import type { PropertyRow } from "./model/list-view";

const texts = ptBR.properties.list;

/** Cards on small screens, a table from `md` up; never scrolls sideways. */
export function PropertiesList({ rows }: { rows: PropertyRow[] }) {
  return (
    <section aria-labelledby={LIST_HEADING_ID} className="flex flex-col gap-3">
      <h2 id={LIST_HEADING_ID} tabIndex={-1} className="sr-only">
        {texts.title}
      </h2>
      <ul className="flex flex-col gap-3 md:hidden">
        {rows.map((row) => (
          <PropertyCard key={row.id} row={row} />
        ))}
      </ul>
      <div className="hidden md:block">
        <PropertiesTable rows={rows} />
      </div>
    </section>
  );
}

function PropertyCard({ row }: { row: PropertyRow }) {
  return (
    <li>
      <Card>
        <CardContent className="flex flex-col gap-3">
          <p className="text-base font-semibold wrap-anywhere">{row.name}</p>
          <p className="text-sm text-muted-foreground wrap-anywhere">
            <span className="sr-only">{texts.municipalityLabel} </span>
            {row.municipality}
          </p>
          <p className="text-sm">
            <span className="sr-only">{texts.areaLabel} </span>
            {row.area}
          </p>
          <DeletePropertyDialog id={row.id} name={row.name} />
        </CardContent>
      </Card>
    </li>
  );
}

function PropertiesTable({ rows }: { rows: PropertyRow[] }) {
  return (
    <Table>
      <PropertiesTableHeader />
      <TableBody>
        {rows.map((row) => (
          <PropertyTableRow key={row.id} row={row} />
        ))}
      </TableBody>
    </Table>
  );
}

function PropertiesTableHeader() {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>{texts.columns.name}</TableHead>
        <TableHead>{texts.columns.municipality}</TableHead>
        <TableHead>{texts.columns.area}</TableHead>
        <TableHead className="w-0">
          <span className="sr-only">{texts.deleteAction}</span>
        </TableHead>
      </TableRow>
    </TableHeader>
  );
}

function PropertyTableRow({ row }: { row: PropertyRow }) {
  return (
    <TableRow>
      <TableCell className="font-medium wrap-anywhere whitespace-normal">{row.name}</TableCell>
      <TableCell className="wrap-anywhere whitespace-normal">{row.municipality}</TableCell>
      <TableCell>{row.area}</TableCell>
      <TableCell>
        <DeletePropertyDialog id={row.id} name={row.name} />
      </TableCell>
    </TableRow>
  );
}
