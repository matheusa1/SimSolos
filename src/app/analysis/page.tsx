import type { Metadata } from "next";
import { AnalysisContent } from "@/components/analysis/reopen/analysis-content";
import { analysisAddress } from "@/components/analysis/reopen/held-screen";
import { analysisPageState } from "@/components/analysis/reopen/page-state";
import { samplingPageState } from "@/components/analysis/reopen/sampling-page-state";
import { PageContainer } from "@/components/layout/page-container";
import { ptBR } from "@/i18n/pt-BR";
import { defaultCorrectionConfig } from "@/server/analysis/defaults";
import { loadSavedAnalysis } from "@/server/history/queries";
import { loadSavedSampling } from "@/server/sampling/queries";

export const metadata: Metadata = {
  title: ptBR.analysis.metadataTitle,
};

type HistoryParam = string | string[] | undefined;
type AnalysisPageProps = { searchParams: Promise<{ analysis?: HistoryParam; sampling?: HistoryParam }> };

/**
 * Dynamic because of the search params; the session is read only to reopen an analysis (CA23) or a
 * sampling (CA05). With both params, the analysis wins and the sampling is not loaded.
 */
export default async function AnalysisPage({ searchParams }: AnalysisPageProps) {
  const params = await searchParams;
  const [state, sampling] = await Promise.all([
    analysisPageState(params.analysis, loadSavedAnalysis),
    samplingPageState({ analysis: params.analysis, sampling: params.sampling }, loadSavedSampling),
  ]);

  return (
    <PageContainer>
      <AnalysisContent
        address={analysisAddress(params.analysis)}
        state={state}
        sampling={sampling}
        defaults={defaultCorrectionConfig()}
      />
    </PageContainer>
  );
}
