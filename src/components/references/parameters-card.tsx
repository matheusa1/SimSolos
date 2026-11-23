import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ptBR } from "@/i18n/pt-BR";
import { LabeledValueList } from "./labeled-value-list";
import { ProductTable } from "./product-table";
import {
  gypsumCriteriaItems,
  gypsumItems,
  limingItems,
  nutrientTargetRows,
  organicMatterItems,
  productTables,
} from "./references-view-model";

const labels = ptBR.references.parameters;

export function ParametersCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg font-semibold">{labels.title}</h2>
        </CardTitle>
        <CardDescription className="flex items-start gap-2">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{labels.note}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <ParameterGroup title={labels.liming.title}>
            <LabeledValueList items={limingItems()} />
          </ParameterGroup>
          <ParameterGroup title={labels.gypsum.title}>
            <LabeledValueList items={gypsumItems()} />
            <p className="pt-2 text-xs font-medium text-muted-foreground">{labels.gypsum.subsoilCriteria}</p>
            <LabeledValueList items={gypsumCriteriaItems()} />
          </ParameterGroup>
          <ParameterGroup title={labels.organicMatter.title}>
            <LabeledValueList items={organicMatterItems()} />
          </ParameterGroup>
        </div>
        <Separator />
        <ParameterGroup title={labels.nutrientTargets.title}>
          <NutrientTargetsTable />
        </ParameterGroup>
        <Separator />
        <ParameterGroup title={labels.products.title}>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {productTables().map((table) => (
              <ProductTable key={table.kind} table={table} />
            ))}
          </div>
        </ParameterGroup>
      </CardContent>
    </Card>
  );
}

function ParameterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function NutrientTargetsTable() {
  const columns = labels.nutrientTargets.columns;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{columns.clayBand}</TableHead>
          <TableHead className="text-right">{columns.phosphorus}</TableHead>
          <TableHead className="text-right">{columns.potassium}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {nutrientTargetRows().map((row) => (
          <TableRow key={row.clayBand}>
            <TableCell>{row.clayBand}</TableCell>
            <TableCell className="text-right tabular-nums">{row.phosphorus}</TableCell>
            <TableCell className="text-right tabular-nums">{row.potassium}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
