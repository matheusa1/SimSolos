import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthLink } from "@/components/auth/auth-link";
import { ConfirmEmailContent } from "@/components/auth/confirm-email-content";
import { readConfirmationLink, type LinkParams } from "@/components/auth/model/link-params";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";

const texts = ptBR.auth;

export const metadata: Metadata = { title: `${texts.confirmEmail.title} — ${ptBR.common.appName}` };

export default async function ConfirmEmailPage({ searchParams }: { searchParams: Promise<LinkParams> }) {
  const link = readConfirmationLink(await searchParams);
  return (
    <AuthCard
      title={texts.confirmEmail.title}
      links={<AuthLink href={AUTH_ROUTES.login}>{texts.links.login}</AuthLink>}
    >
      <ConfirmEmailContent link={link} />
    </AuthCard>
  );
}
