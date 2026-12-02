import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthLink } from "@/components/auth/auth-link";
import { ResetPasswordContent } from "@/components/auth/reset-password-content";
import { readResetLink, type LinkParams } from "@/components/auth/model/link-params";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";

const texts = ptBR.auth;

export const metadata: Metadata = { title: `${texts.resetPassword.title} — ${ptBR.common.appName}` };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<LinkParams> }) {
  const link = readResetLink(await searchParams);
  return (
    <AuthCard
      title={texts.resetPassword.title}
      links={<AuthLink href={AUTH_ROUTES.login}>{texts.links.login}</AuthLink>}
    >
      <ResetPasswordContent link={link} />
    </AuthCard>
  );
}
