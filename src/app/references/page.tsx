import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { BibliographyCard } from "@/components/references/bibliography-card";
import { CalculationRulesCard } from "@/components/references/calculation-rules-card";
import { InterpretationTablesCard } from "@/components/references/interpretation-tables-card";
import { LimitationsSection } from "@/components/references/limitations-section";
import { ParametersCard } from "@/components/references/parameters-card";
import { PageHeader } from "@/components/shared/page-header";
import { ptBR } from "@/i18n/pt-BR";

const { references } = ptBR;

export const metadata: Metadata = {
  title: references.metadataTitle,
};

export default function ReferencesPage() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-6 md:gap-8">
        <PageHeader title={references.title} description={references.description} />
        <CalculationRulesCard />
        <InterpretationTablesCard />
        <ParametersCard />
        <LimitationsSection />
        <BibliographyCard />
      </div>
    </PageContainer>
  );
}
