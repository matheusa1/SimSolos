import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { PropertiesPageBody } from "@/components/properties/properties-page-body";
import { PageHeader } from "@/components/shared/page-header";
import { ptBR } from "@/i18n/pt-BR";
import { requirePropertiesAccess } from "@/server/properties/require-properties-access";

const { list } = ptBR.properties;

export const metadata: Metadata = { title: list.metadataTitle };

export default async function PropertiesPage() {
  const { available } = await requirePropertiesAccess();

  return (
    <PageContainer>
      <div className="flex flex-col gap-6 md:gap-8">
        <PageHeader title={list.title} description={list.description} />
        <PropertiesPageBody available={available}>{/* Property list: next task. */}</PropertiesPageBody>
      </div>
    </PageContainer>
  );
}
