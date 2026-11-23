import type { CsvDelimiter } from "./csv-delimiter";
import type { CsvReadError } from "./csv-read";
import type { CsvTable } from "./csv-table";
import type { ColumnMapping } from "./mapping-types";
import type { Sample } from "./sample-types";

export type WizardStep = "file" | "columns" | "finish";

export type WizardFile = { name: string; text: string; delimiter: CsvDelimiter; table: CsvTable };

export type WizardState = {
  step: WizardStep;
  file: WizardFile | null;
  fileError: CsvReadError | null;
  mapping: ColumnMapping | null;
  /** Headers of an applied saved mapping that are absent from the current file. */
  missingHeaders: string[];
  /** Filled when the columns step is concluded. */
  samples: Sample[];
};

export function initialWizardState(): WizardState {
  return { step: "file", file: null, fileError: null, mapping: null, missingHeaders: [], samples: [] };
}
