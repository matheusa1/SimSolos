import Link from "next/link";
import { Sprout } from "lucide-react";
import { ptBR } from "@/i18n/pt-BR";
import { NavLink } from "./nav-link";
import { MapMenuItem } from "./map-menu-item";

const { common } = ptBR;

/** Brand links back to the home page; on small screens the menu wraps to a second row. */
export function Topbar() {
  return (
    <header className="flex flex-col gap-2 border-b border-border bg-card px-4 py-3 md:h-16 md:flex-row md:items-center md:justify-between md:gap-4 md:px-8 md:py-0">
      <Link
        href="/"
        aria-label={common.nav.homeLabel}
        className="flex min-w-0 items-center gap-2 rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Sprout aria-hidden="true" className="size-5 shrink-0 text-primary" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">{common.appName}</span>
          <span className="truncate text-xs text-muted-foreground">{common.appTagline}</span>
        </span>
      </Link>

      <nav aria-label={common.nav.label} className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <NavLink href="/analysis">{common.nav.analysis}</NavLink>
        <NavLink href="/simulations">{common.nav.simulations}</NavLink>
        <NavLink href="/references">{common.nav.references}</NavLink>
        <MapMenuItem />
      </nav>
    </header>
  );
}
