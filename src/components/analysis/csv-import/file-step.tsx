import { Alert } from "@/components/ui/alert";
import { SelectField } from "@/components/shared/select-field";
import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import type { CsvDelimiter } from "./model/csv-delimiter";
import type { WizardFile } from "./model/wizard-state";
import { FileDropzone } from "./file-dropzone";
import { FilePreviewTable } from "./file-preview-table";
import type { CsvImportWizard } from "./use-csv-import-wizard";

const texts = ptBR.csvImport.file;

const DELIMITER_OPTIONS = [
  { value: ",", label: texts.separator.comma },
  { value: ";", label: texts.separator.semicolon },
];

function rowsText(count: number): string {
  if (count === 1) return texts.dataRowsOne;
  return fillTemplate(texts.dataRowsMany, { count });
}

function loadedText(file: WizardFile | null): string {
  if (!file) return "";
  return `${fillTemplate(texts.fileName, { name: file.name })}. ${rowsText(file.table.rows.length)}`;
}

/** Always rendered (empty at first) so the loaded file is announced when its text appears. */
function FileStatus({ file }: { file: WizardFile | null }) {
  return (
    <p role="status" className="text-sm break-words">
      {loadedText(file)}
    </p>
  );
}

function FileError({ code }: { code: keyof typeof texts.errors | null }) {
  if (!code) return null;
  return <Alert variant="destructive">{texts.errors[code]}</Alert>;
}

function LoadedFile({ wizard, file }: { wizard: CsvImportWizard; file: WizardFile }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="md:max-w-xs">
        <SelectField
          id="csv-delimiter"
          label={texts.separator.label}
          value={file.delimiter}
          options={DELIMITER_OPTIONS}
          onChange={(value) => wizard.setDelimiter(value as CsvDelimiter)}
        />
      </div>
      <FilePreviewTable state={wizard.state} />
    </div>
  );
}

function LoadedFileOrNothing({ wizard }: { wizard: CsvImportWizard }) {
  const { file } = wizard.state;
  if (!file) return null;
  return <LoadedFile wizard={wizard} file={file} />;
}

export function FileStep({ wizard }: { wizard: CsvImportWizard }) {
  return (
    <div className="flex flex-col gap-4">
      <FileDropzone onFile={wizard.chooseFile} />
      <FileStatus file={wizard.state.file} />
      <FileError code={wizard.state.fileError} />
      <LoadedFileOrNothing wizard={wizard} />
    </div>
  );
}
