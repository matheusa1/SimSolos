import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { CreatePropertyForm } from "@/components/properties/create/create-property-form";
import { parseOrigin } from "@/components/properties/create/model/destination";
import { PropertiesPageBody } from "@/components/properties/properties-page-body";
import { PageHeader } from "@/components/shared/page-header";
import { ptBR } from "@/i18n/pt-BR";
import { requirePropertiesAccess } from "@/server/properties/require-properties-access";

const { form } = ptBR.properties;

export const metadata: Metadata = { title: form.metadataTitle };

type NewPropertyPageProps = { searchParams: Promise<{ from?: string | string[] }> };

export default async function NewPropertyPage({ searchParams }: NewPropertyPageProps) {
  const origin = parseOrigin((await searchParams).from);
  const { available } = await requirePropertiesAccess();

  return (
    <PageContainer>
      <div className="flex flex-col gap-6 md:gap-8">
        <PageHeader title={form.title} description={form.description} />
        <PropertiesPageBody available={available}><CreatePropertyForm origin={origin} /></PropertiesPageBody>
      </div>
    </PageContainer>
  );
}
