import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthLink } from "@/components/auth/auth-link";
import { LoginForm } from "@/components/auth/forms/login-form";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";

const texts = ptBR.auth;

export const metadata: Metadata = { title: `${texts.signIn.title} — ${ptBR.common.appName}` };

export default function LoginPage() {
  const links = (
    <>
      <AuthLink href={AUTH_ROUTES.register}>{texts.links.register}</AuthLink>
      <AuthLink href={AUTH_ROUTES.forgotPassword}>{texts.links.forgotPassword}</AuthLink>
    </>
  );
  return (
    <AuthCard title={texts.signIn.title} description={texts.signIn.description} links={links}>
      <LoginForm />
    </AuthCard>
  );
}
