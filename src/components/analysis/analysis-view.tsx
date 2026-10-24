"use client";

import { Settings } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import type { AnalysisResult } from "@/server/analysis/interpret-analysis";
import { CorrectionConfigDialog } from "./config/correction-config-dialog";
import { AnalysisForm } from "./form/analysis-form";
import { AnalysisResults, AnalysisResultsPlaceholder } from "./results";
import { useAnalysisView } from "./use-analysis-view";

const texts = ptBR.analysis;

/** Analysis screen: header with the settings action, report form, settings modal and results. */
export function AnalysisView({ defaults }: { defaults: DefaultCorrectionConfig }) {
  const { inputSummaryRef, configSummaryRef, ...view } = useAnalysisView(defaults);

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <PageHeader
        title={texts.title}
        description={texts.description}
        actions={<ConfigButton onClick={view.configDialog.open} />}
      />
      <AnalysisForm view={view} inputSummaryRef={inputSummaryRef} configSummaryRef={configSummaryRef} />
      <CorrectionConfigDialog dialog={view.configDialog} fieldErrors={view.fieldErrors} />
      <ResultsSlot result={view.result} />
    </div>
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
