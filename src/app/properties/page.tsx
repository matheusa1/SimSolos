import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { loadMapScreen } from "@/components/properties/map/load-map-screen";
import { PropertiesMapScreen } from "@/components/properties/map/properties-map-screen";
import { ptBR } from "@/i18n/pt-BR";

export const metadata: Metadata = { title: ptBR.propertiesMap.metadataTitle };

export default async function PropertiesPage() {
  const view = await loadMapScreen();
  return (
    <PageContainer className="max-w-7xl">
      <PropertiesMapScreen view={view} />
    </PageContainer>
  );
}
