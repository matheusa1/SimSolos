import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { PropertiesPageActions } from "@/components/properties/list/properties-page-actions";
import { loadPropertiesView } from "@/components/properties/list/load-properties-view";
import { PropertiesListBody } from "@/components/properties/list/properties-list-body";
import { PropertiesPageBody } from "@/components/properties/properties-page-body";
import { PageHeader } from "@/components/shared/page-header";
import { ptBR } from "@/i18n/pt-BR";
import { requirePropertiesAccess } from "@/server/properties/require-properties-access";

const { list } = ptBR.properties;

export const metadata: Metadata = { title: list.metadataTitle };

export default async function PropertiesPage() {
  const { available } = await requirePropertiesAccess();
  const view = await loadPropertiesView(available);

  return (
    <PageContainer>
      <div className="flex flex-col gap-6 md:gap-8">
        <PageHeader title={list.title} description={list.description} actions={<PropertiesPageActions view={view} />} />
        <PropertiesPageBody available={available}>
          <PropertiesListBody view={view} />
        </PropertiesPageBody>
      </div>
    </PageContainer>
  );
}
