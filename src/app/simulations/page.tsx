import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { Disclaimer } from "@/components/shared/disclaimer";
import { PageHeader } from "@/components/shared/page-header";
import { SimulationsView } from "@/components/simulations/simulations-view";
import { ptBR } from "@/i18n/pt-BR";

const { simulations } = ptBR;

export const metadata: Metadata = {
  title: simulations.metadataTitle,
};

export default function SimulationsPage() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-6 md:gap-8">
        <PageHeader title={simulations.title} description={simulations.description} />
        <SimulationsView />
        <Disclaimer kind="support" />
      </div>
    </PageContainer>
  );
}
