import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { AuthLink } from "../auth-link";

/** The caller picks the alert: whether it takes focus depends on how the link was refused. */
export function InvalidResetLink({ alert }: { alert: React.ReactNode }) {
  return (
    <>
      {alert}
      <AuthLink href={AUTH_ROUTES.forgotPassword}>{ptBR.auth.links.newResetLink}</AuthLink>
    </>
  );
}
