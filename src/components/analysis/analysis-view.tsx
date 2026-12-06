"use client";

import type { ReactNode, RefObject } from "react";
import { Settings, Upload } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import { CorrectionConfigDialog } from "./config/correction-config-dialog";
import { ImportDialogs } from "./csv-import/import-dialogs";
import { SamplingArea } from "./csv-import/sampling-area";
import { AnalysisForm } from "./form/analysis-form";
import { ReopenedNotice } from "./reopen/reopened-notice";
import { ReopenedSamplingConfirm } from "./reopen/reopened-sampling-dialog";
import type { SamplingPageState } from "./reopen/sampling-page-state";
import { SamplingUnavailableNotice } from "./reopen/unavailable-notice";
import { useReopenedSampling } from "./reopen/use-reopened-sampling";
import type { AnalysisViewInitial } from "./reopen/view-state";
import { ResultsSlot } from "./results";
import { useAnalysisView, type AnalysisViewState } from "./use-analysis-view";

const texts = ptBR.analysis;

type AnalysisViewProps = {
  defaults: DefaultCorrectionConfig;
  initial: AnalysisViewInitial;
  /** The sampling the address asks to restore (CA05). */
  sampling: SamplingPageState;
  /** What could not be loaded, shown under the header. */
  loadNotice: ReactNode;
  /** The saved analysis left the form (cleared or replaced). */
  onCloseSaved: () => void;
};

/** Analysis screen: header with the settings action, report form, settings modal and results. */
export function AnalysisView({ defaults, initial, sampling, loadNotice, onCloseSaved }: AnalysisViewProps) {
  const { inputSummaryRef, configSummaryRef, ...view } = useAnalysisView(defaults, initial, onCloseSaved);
  const samplingReplace = useReopenedSampling(sampling, view.samples);

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <PageHeader title={texts.title} description={texts.description} actions={<HeaderActions view={view} />} />
      {loadNotice}
      <SamplingUnavailableNotice shown={sampling.kind === "unavailable" || samplingReplace.failed} />
      <ReopenedNotice notice={view.reopened} />
      <SamplingArea samples={view.samples} />
      <AnalysisForm view={view} inputSummaryRef={inputSummaryRef} configSummaryRef={configSummaryRef} />
      <CorrectionConfigDialog dialog={view.configDialog} fieldErrors={view.fieldErrors} />
      <ResultsSlot view={view} />
      <ImportDialogs samples={view.samples} />
      <ReopenedSamplingConfirm dialog={samplingReplace} finalFocusRef={view.samples.importDialog.buttonRef} />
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
