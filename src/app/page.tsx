import { PageContainer } from "@/components/layout/page-container";
import { ptBR } from "@/i18n/pt-BR";

const { common } = ptBR;

export default function Home() {
  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">{common.appName}</h1>
      <p className="text-muted-foreground mt-2">{common.appTagline}</p>
    </PageContainer>
  );
}
