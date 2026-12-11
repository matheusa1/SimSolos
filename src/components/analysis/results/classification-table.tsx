"use client";

import { useMemo, useState } from "react";
import type { Classification } from "@/agronomy/classification";
import { ClassBadge } from "@/components/shared/class-badge";
import { Disclaimer } from "@/components/shared/disclaimer";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ptBR } from "@/i18n/pt-BR";
import type { AttributeKey, ClayBandKey } from "@/reference-data";
import { AttributeSearch } from "./attribute-search";
import { CustomizedRulesNotice } from "./customized-rules-notice";
import { ResultsCardHeader } from "./results-card-header";
import {
  clayBandText,
  classificationRows,
  filterClassificationRows,
  hasNonClassifiable,
  type ClassificationRowView,
  type ResultOrigin,
} from "./results-view-model";

const texts = ptBR.analysis.results.classification;
const COLUMN_COUNT = 4;
const TABLE_ID = "results-classification-table";

export type ClassificationTableProps = {
  classifications: Classification[];
  clayBand: ClayBandKey;
  customizedAttributes: AttributeKey[];
  origin: ResultOrigin;
};

export function ClassificationTable({ classifications, clayBand, customizedAttributes, origin }: ClassificationTableProps) {
  const [query, setQuery] = useState("");
  const rows = useMemo(() => classificationRows(classifications), [classifications]);
  const visibleRows = filterClassificationRows(rows, query);

  return (
    <Card>
      <ResultsCardHeader id="results-classification-title" title={texts.title} description={texts.description} />
      <CardContent className="flex flex-col gap-4">
        <AttributeSearch value={query} onChange={setQuery} controlsId={TABLE_ID} />
        <Table id={TABLE_ID} aria-labelledby="results-classification-title" className="min-w-md">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">{texts.columns.attribute}</TableHead>
              <TableHead scope="col">{texts.columns.value}</TableHead>
              <TableHead scope="col">{texts.columns.unit}</TableHead>
              <TableHead scope="col">{texts.columns.class}</TableHead>
            </TableRow>
          </TableHeader>
          <ClassificationRows rows={visibleRows} />
        </Table>
        <p className="text-sm text-muted-foreground">{clayBandText(clayBand)}</p>
        <CustomizedRulesNotice attributes={customizedAttributes} origin={origin} />
        <NonClassifiableNotice show={hasNonClassifiable(classifications)} />
      </CardContent>
    </Card>
  );
}

function ClassificationRows({ rows }: { rows: ClassificationRowView[] }) {
  if (rows.length === 0) {
    return (
      <TableBody>
        <TableRow>
          <TableCell colSpan={COLUMN_COUNT} className="py-6 text-center text-muted-foreground">
            {texts.empty}
          </TableCell>
        </TableRow>
      </TableBody>
    );
  }
  return (
    <TableBody>
      {rows.map((row) => (
        <ClassificationRow key={row.attribute} row={row} />
      ))}
    </TableBody>
  );
}

function ClassificationRow({ row }: { row: ClassificationRowView }) {
  return (
    <TableRow>
      <TableHead scope="row" className="font-medium whitespace-normal">
        {row.label}
      </TableHead>
      <TableCell className="tabular-nums">{row.value}</TableCell>
      <TableCell className="text-muted-foreground">{row.unit}</TableCell>
      <TableCell>
        <ClassBadge classKey={row.classKey} status={row.status} showAttentionText />
      </TableCell>
    </TableRow>
  );
}

function NonClassifiableNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return <Disclaimer kind="nonClassifiable" />;
}
