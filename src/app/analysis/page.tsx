import type { Metadata } from "next";
import { AnalysisContent } from "@/components/analysis/reopen/analysis-content";
import { analysisAddress } from "@/components/analysis/reopen/held-screen";
import { analysisPageState } from "@/components/analysis/reopen/page-state";
import { PageContainer } from "@/components/layout/page-container";
import { ptBR } from "@/i18n/pt-BR";
import { defaultCorrectionConfig } from "@/server/analysis/defaults";
import { loadSavedAnalysis } from "@/server/history/queries";

export const metadata: Metadata = {
  title: ptBR.analysis.metadataTitle,
};

type AnalysisPageProps = { searchParams: Promise<{ analysis?: string | string[] }> };

/** Dynamic because of the search params; the session is read only to reopen an analysis (CA23). */
export default async function AnalysisPage({ searchParams }: AnalysisPageProps) {
  const { analysis } = await searchParams;
  const state = await analysisPageState(analysis, loadSavedAnalysis);

  return (
    <PageContainer>
      <AnalysisContent address={analysisAddress(analysis)} state={state} defaults={defaultCorrectionConfig()} />
    </PageContainer>
  );
}
