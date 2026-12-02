"use client";

import { useAccountState } from "@/components/auth/session/use-account-state";
import { ptBR } from "@/i18n/pt-BR";
import { NavLink } from "./nav-link";

/** Shown only to a connected account (CA02); nothing while loading or anonymous. */
export function PropertiesNavItem() {
  const account = useAccountState();
  if (account.status !== "registered") return null;
  return <NavLink href="/properties">{ptBR.common.nav.properties}</NavLink>;
}
