"use client";

import { ptBR } from "@/i18n/pt-BR";
import { AFTER_AUTH_ROUTE, AUTH_ROUTES } from "@/lib/auth-routes";
import { AuthLink } from "../auth-link";
import type { AccountState } from "../model/account-state";
import { useAccountState } from "./use-account-state";

const texts = ptBR.auth;

const MESSAGES: Record<AccountState["status"], string> = {
  loading: texts.confirmEmail.checking,
  registered: texts.confirmEmail.signedIn,
  anonymous: texts.confirmEmail.signedOut,
};

/** Only claims the visitor is signed in after the client session says so. */
export function ConfirmedEmailStatus() {
  const { status } = useAccountState();
  return (
    <>
      <p role="status" className="text-sm">
        {MESSAGES[status]}
      </p>
      <NextStep status={status} />
    </>
  );
}

function NextStep({ status }: { status: AccountState["status"] }) {
  if (status === "loading") return null;
  if (status === "registered") return <AuthLink href={AFTER_AUTH_ROUTE}>{texts.links.analysis}</AuthLink>;
  return <AuthLink href={AUTH_ROUTES.login}>{texts.links.goToLogin}</AuthLink>;
}
