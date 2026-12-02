import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { PropertiesPageBody } from "@/components/properties/properties-page-body";
import { PageHeader } from "@/components/shared/page-header";
import { ptBR } from "@/i18n/pt-BR";
import { requirePropertiesAccess } from "@/server/properties/require-properties-access";

const { form } = ptBR.properties;

export const metadata: Metadata = { title: form.metadataTitle };

export default async function NewPropertyPage() {
  const { available } = await requirePropertiesAccess();

  return (
    <PageContainer>
      <div className="flex flex-col gap-6 md:gap-8">
        <PageHeader title={form.title} description={form.description} />
        <PropertiesPageBody available={available}>{/* Property form: next task. */}</PropertiesPageBody>
      </div>
    </PageContainer>
  );
}
