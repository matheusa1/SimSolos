"use client";

import type { RefObject } from "react";
import { Settings, Upload } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import type { AnalysisResult } from "@/server/analysis/interpret-analysis";
import { CorrectionConfigDialog } from "./config/correction-config-dialog";
import { CsvImportDialog } from "./csv-import/csv-import-dialog";
import { ReplaceSamplesDialog } from "./csv-import/replace-samples-dialog";
import { SamplesStatus } from "./csv-import/samples-status";
import { SamplesPanel } from "./csv-import/samples-panel";
import { AnalysisForm } from "./form/analysis-form";
import { AnalysisResults, AnalysisResultsPlaceholder } from "./results";
import { useAnalysisView, type AnalysisViewState } from "./use-analysis-view";

const texts = ptBR.analysis;

/** Analysis screen: header with the settings action, report form, settings modal and results. */
export function AnalysisView({ defaults }: { defaults: DefaultCorrectionConfig }) {
  const { inputSummaryRef, configSummaryRef, ...view } = useAnalysisView(defaults);

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <PageHeader
        title={texts.title}
        description={texts.description}
        actions={<HeaderActions view={view} />}
      />
      <SamplesStatus announcement={view.samples.announcement} />
      <SamplesPanel model={view.samples.model} samples={view.samples} />
      <AnalysisForm view={view} inputSummaryRef={inputSummaryRef} configSummaryRef={configSummaryRef} />
      <CorrectionConfigDialog dialog={view.configDialog} fieldErrors={view.fieldErrors} />
      <ResultsSlot result={view.result} />
      <CsvImportDialog
        open={view.samples.importDialog.isOpen}
        onOpenChange={view.samples.importDialog.setOpen}
        onImport={view.samples.importDialog.onImport}
        finalFocusRef={view.samples.importDialog.buttonRef}
      />
      <ReplaceSamplesDialog
        open={view.samples.replaceDialog.isOpen}
        onConfirm={view.samples.replaceDialog.confirm}
        onCancel={view.samples.replaceDialog.cancel}
        finalFocusRef={view.samples.replaceDialog.finalFocusRef}
      />
    </div>
  );
}

function HeaderActions({ view }: { view: AnalysisViewState }) {
  return (
    <>
      <ImportButton buttonRef={view.samples.importDialog.buttonRef} onClick={() => view.samples.importDialog.setOpen(true)} />
      <ConfigButton onClick={view.configDialog.open} />
    </>
  );
}

function ImportButton({ onClick, buttonRef }: { onClick: () => void; buttonRef: RefObject<HTMLButtonElement | null> }) {
  return (
    <Button ref={buttonRef} type="button" variant="outline" aria-haspopup="dialog" onClick={onClick} className="h-10 md:h-8">
      <Upload aria-hidden="true" />
      {ptBR.csvImport.button}
    </Button>
  );
}

function ConfigButton({ onClick }: { onClick: () => void }) {
  return (
    <Button type="button" variant="outline" aria-haspopup="dialog" onClick={onClick} className="h-10 md:h-8">
      <Settings aria-hidden="true" />
      {texts.config.open}
    </Button>
  );
}

/** The placeholder holds the place until the first successful interpretation. */
function ResultsSlot({ result }: { result: AnalysisResult | null }) {
  if (result === null) return <AnalysisResultsPlaceholder />;
  return <AnalysisResults result={result} />;
}
