import { AuthLink } from "@/components/auth/auth-link";
import { FocusedFailureAlert } from "@/components/auth/forms/form-feedback";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import type { HistoryActionOutcome } from "../model/action-outcome";

/** Why an action was refused; takes focus. Clear it before retrying so a new failure is read again. */
export function ActionFailureNotice({ failure }: { failure?: HistoryActionOutcome }) {
  if (failure?.status !== "failed") return null;
  return (
    <>
      <FocusedFailureAlert message={failure.message} />
      <SignInLink needsSignIn={failure.needsSignIn} />
    </>
  );
}

function SignInLink({ needsSignIn }: { needsSignIn: boolean }) {
  if (!needsSignIn) return null;
  return <AuthLink href={AUTH_ROUTES.login}>{ptBR.history.signIn}</AuthLink>;
}
