import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ptBR } from "@/i18n/pt-BR";
import { filePreview } from "./model/wizard-preview";
import type { WizardState } from "./model/wizard-state";

const texts = ptBR.csvImport.file;
const TITLE_ID = "csv-file-preview-title";

/** The scrollable region is focusable so keyboard users can scroll a wide CSV without stretching the modal. */
export function FilePreviewTable({ state }: { state: WizardState }) {
  const { headers, rows } = filePreview(state);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h4 id={TITLE_ID} className="text-sm font-medium">
        {texts.previewTitle}
      </h4>
      <div
        role="region"
        tabIndex={0}
        aria-labelledby={TITLE_ID}
        className="min-w-0 rounded-lg border outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Table>
          <TableCaption className="sr-only">{texts.previewCaption}</TableCaption>
          <TableHeader>
            <TableRow>
              {headers.map((header, index) => (
                <TableHead key={`${header}-${index}`}>{header}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, rowIndex) => (
              <TableRow key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <TableCell key={cellIndex}>{cell}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
