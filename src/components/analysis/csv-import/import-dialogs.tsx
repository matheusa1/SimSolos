import { CsvImportDialog } from "./csv-import-dialog";
import { ReplaceSamplesDialog } from "./replace-samples-dialog";
import type { SamplesView } from "./use-samples-view";

/** The CSV import dialog and the confirmation before replacing the current samples. */
export function ImportDialogs({ samples }: { samples: SamplesView }) {
  const { importDialog, replaceDialog } = samples;
  return (
    <>
      <CsvImportDialog
        open={importDialog.isOpen}
        onOpenChange={importDialog.setOpen}
        onImport={importDialog.onImport}
        finalFocusRef={importDialog.buttonRef}
      />
      <ReplaceSamplesDialog
        open={replaceDialog.isOpen}
        onConfirm={replaceDialog.confirm}
        onCancel={replaceDialog.cancel}
        finalFocusRef={replaceDialog.finalFocusRef}
        description={replaceDialog.description}
      />
    </>
  );
}
