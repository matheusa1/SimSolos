import Link from "next/link";
import { Sprout } from "lucide-react";
import { ptBR } from "@/i18n/pt-BR";
import { PROPERTIES_ROUTES } from "@/lib/properties-routes";
import { NavLink } from "./nav-link";
import { AccountMenu } from "@/components/auth/session/account-menu";
import { HistoryNavButton } from "@/components/history/drawer/history-nav-button";

const { common } = ptBR;

// The analysis page keeps an imported sampling only in memory.
const PRESERVED_PAGES = ["/analysis"] as const;

/** Brand links back to the home page; below `lg` the menu and the account area stack under it. */
export function Topbar() {
  return (
    <header className="flex flex-col gap-2 border-b border-border bg-card px-4 py-3 md:px-8 lg:min-h-16 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:py-2">
      <Brand />
      <MainNav />
      <AccountMenu />
    </header>
  );
}

function Brand() {
  return (
    <Link
      href="/"
      aria-label={common.nav.homeLabel}
      className="flex min-w-0 items-center gap-2 rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <Sprout aria-hidden="true" className="size-5 shrink-0 text-primary" />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-semibold">{common.appName}</span>
        <span className="truncate text-xs text-muted-foreground lg:hidden xl:block">{common.appTagline}</span>
      </span>
    </Link>
  );
}

function MainNav() {
  return (
    <nav aria-label={common.nav.label} className="flex flex-wrap items-center gap-x-5 gap-y-1">
      <NavLink href="/analysis">{common.nav.analysis}</NavLink>
      <NavLink href="/simulations">{common.nav.simulations}</NavLink>
      <NavLink href="/references">{common.nav.references}</NavLink>
      <NavLink href={PROPERTIES_ROUTES.list} newTabFrom={PRESERVED_PAGES}>
        {common.nav.properties}
      </NavLink>
      <HistoryNavButton>{common.nav.history}</HistoryNavButton>
    </nav>
  );
}
