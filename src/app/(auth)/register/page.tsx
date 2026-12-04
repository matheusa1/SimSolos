import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthLink } from "@/components/auth/auth-link";
import { RegisterForm } from "@/components/auth/forms/register-form";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";

const texts = ptBR.auth;

export const metadata: Metadata = { title: `${texts.signUp.title} — ${ptBR.common.appName}` };

export default function RegisterPage() {
  return (
    <AuthCard
      title={texts.signUp.title}
      description={texts.signUp.description}
      links={<AuthLink href={AUTH_ROUTES.login}>{texts.links.hasAccount}</AuthLink>}
    >
      <RegisterForm />
    </AuthCard>
  );
}
