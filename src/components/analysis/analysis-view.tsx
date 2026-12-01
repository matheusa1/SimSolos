"use client";

import type { ReactNode, RefObject } from "react";
import { Settings, Upload } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import { CorrectionConfigDialog } from "./config/correction-config-dialog";
import { ImportDialogs } from "./csv-import/import-dialogs";
import { SamplesStatus } from "./csv-import/samples-status";
import { SamplesPanel } from "./csv-import/samples-panel";
import { AnalysisForm } from "./form/analysis-form";
import { ReopenedNotice } from "./reopen/reopened-notice";
import type { AnalysisViewInitial } from "./reopen/view-state";
import { ResultsSlot } from "./results";
import { useAnalysisView, type AnalysisViewState } from "./use-analysis-view";

const texts = ptBR.analysis;

type AnalysisViewProps = {
  defaults: DefaultCorrectionConfig;
  initial: AnalysisViewInitial;
  /** What could not be loaded, shown under the header. */
  loadNotice: ReactNode;
  /** The saved analysis left the form (cleared or replaced). */
  onCloseSaved: () => void;
};

/** Analysis screen: header with the settings action, report form, settings modal and results. */
export function AnalysisView({ defaults, initial, loadNotice, onCloseSaved }: AnalysisViewProps) {
  const { inputSummaryRef, configSummaryRef, ...view } = useAnalysisView(defaults, initial, onCloseSaved);

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <PageHeader title={texts.title} description={texts.description} actions={<HeaderActions view={view} />} />
      {loadNotice}
      <ReopenedNotice notice={view.reopened} />
      <SamplesStatus announcement={view.samples.announcement} />
      <SamplesPanel model={view.samples.model} samples={view.samples} />
      <AnalysisForm view={view} inputSummaryRef={inputSummaryRef} configSummaryRef={configSummaryRef} />
      <CorrectionConfigDialog dialog={view.configDialog} fieldErrors={view.fieldErrors} />
      <ResultsSlot result={view.result} historyStatus={view.historyStatus} isPending={view.isPending} />
      <ImportDialogs samples={view.samples} />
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
