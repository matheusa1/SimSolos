import { SAMPLE_SEMICOLON, encodeUtf8 } from "./csv-fixtures";
import { readCsvFile } from "./csv-index";
import { loadFile } from "./wizard-state";
import { initialWizardState, type WizardState } from "./wizard-state-types";

export const FILE_A = SAMPLE_SEMICOLON;
export const FILE_E = SAMPLE_SEMICOLON.split("\n")
  .map((line) => {
    const cells = line.split(";");
    cells.splice(5, 1);
    return cells.join(";");
  })
  .join("\n");

export function stateWith(text: string, name = "a.csv"): WizardState {
  const result = readCsvFile({ fileName: name, bytes: encodeUtf8(text) });
  return loadFile(initialWizardState(), name, result);
}
