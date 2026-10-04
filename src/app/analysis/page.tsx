import type { Metadata } from "next";
import { AnalysisView } from "@/components/analysis/analysis-view";
import { PageContainer } from "@/components/layout/page-container";
import { ptBR } from "@/i18n/pt-BR";
import { defaultCorrectionConfig } from "@/server/analysis/defaults";

export const metadata: Metadata = {
  title: ptBR.analysis.metadataTitle,
};

export default function AnalysisPage() {
  return (
    <PageContainer>
      <AnalysisView defaults={defaultCorrectionConfig()} />
    </PageContainer>
  );
}
