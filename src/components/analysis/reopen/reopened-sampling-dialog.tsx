import type { RefObject } from "react";
import { ptBR } from "@/i18n/pt-BR";
import { ReplaceSamplesDialog } from "../csv-import/replace-samples-dialog";
import type { ReopenedSamplingDialog } from "./use-reopened-sampling";

type Props = { dialog: ReopenedSamplingDialog; finalFocusRef: RefObject<HTMLButtonElement | null> };

/** The import's replace confirmation, before a sampling opened from the history takes the screen (CA06). */
export function ReopenedSamplingConfirm({ dialog, finalFocusRef }: Props) {
  return (
    <ReplaceSamplesDialog
      open={dialog.isOpen}
      onConfirm={dialog.confirm}
      onCancel={dialog.cancel}
      finalFocusRef={finalFocusRef}
      description={ptBR.reopen.samplingReplace}
    />
  );
}
