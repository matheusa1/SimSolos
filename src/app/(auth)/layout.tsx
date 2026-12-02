import { AuthLink } from "@/components/auth/auth-link";
import { PageContainer } from "@/components/layout/page-container";
import { ptBR } from "@/i18n/pt-BR";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageContainer>
      <div className="mx-auto flex w-full max-w-md flex-col gap-4">
        {children}
        <AuthLink href="/">{ptBR.auth.links.continueWithoutAccount}</AuthLink>
      </div>
    </PageContainer>
  );
}
