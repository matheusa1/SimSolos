import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthLink } from "@/components/auth/auth-link";
import { ForgotPasswordForm } from "@/components/auth/forms/forgot-password-form";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";

const texts = ptBR.auth;

export const metadata: Metadata = { title: `${texts.forgotPassword.title} — ${ptBR.common.appName}` };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title={texts.forgotPassword.title}
      description={texts.forgotPassword.description}
      links={<AuthLink href={AUTH_ROUTES.login}>{texts.links.login}</AuthLink>}
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
