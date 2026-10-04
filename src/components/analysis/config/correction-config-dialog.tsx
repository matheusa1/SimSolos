"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import type { AnalysisFieldErrors } from "@/server/analysis/interpret-analysis";
import { errorsAt } from "../analysis-errors-model";
import { TARGET_BASE_SATURATION_FIELD, targetBaseSaturationSpec } from "../analysis-form-model";
import { CONFIG_SECTIONS } from "../correction-config-model";
import { AnalysisField } from "../form/analysis-field";
import type { ConfigDialogState } from "../use-analysis-view";
import { ConfigSectionFields } from "./config-section-fields";

const texts = ptBR.analysis.config;

type CorrectionConfigDialogProps = { dialog: ConfigDialogState; fieldErrors: AnalysisFieldErrors };

/**
 * "Configuração da correção". Edits stay in a draft: closing (Cancelar, Esc, backdrop) discards them.
 * The height cap mirrors the dialog's own `calc(100%-2rem)` width margin so long content scrolls.
 */
export function CorrectionConfigDialog({ dialog, fieldErrors }: CorrectionConfigDialogProps) {
  return (
    <Dialog open={dialog.isOpen} onOpenChange={dialog.setOpen}>
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <form noValidate onSubmit={dialog.apply} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{texts.title}</DialogTitle>
            <DialogDescription>{texts.description}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <AnalysisField
              idPrefix="config"
              spec={targetBaseSaturationSpec()}
              value={dialog.draft.targetBaseSaturation}
              error={errorsAt(fieldErrors.input, TARGET_BASE_SATURATION_FIELD)}
              onChange={dialog.setTarget}
            />
          </div>
          {CONFIG_SECTIONS.map((section) => (
            <ConfigSectionFields
              key={section}
              section={section}
              values={dialog.draft.config[section]}
              fieldErrors={fieldErrors.config}
              onProductChange={dialog.setProduct}
              onParamChange={dialog.setParam}
            />
          ))}
          <p className="text-xs text-muted-foreground">{texts.note}</p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={dialog.close} className="h-10 md:h-8">
              {texts.cancel}
            </Button>
            <Button type="submit" className="h-10 md:h-8">
              {texts.apply}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
