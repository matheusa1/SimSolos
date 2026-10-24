import { Sprout } from "lucide-react";
import { NavLink } from "./nav-link";
import { ptBR } from "@/i18n/pt-BR";

const { common } = ptBR;

export function Topbar() {
  return (
    <header className="bg-card border-b border-border h-16 px-4 md:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-2 min-w-0">
        <Sprout aria-hidden="true" className="size-5 shrink-0 text-primary" />
        <div className="min-w-0">
          <div className="font-semibold text-sm truncate">
            {common.appName}
          </div>
          <div className="text-xs text-muted-foreground truncate">
            {common.appTagline}
          </div>
        </div>
      </div>

      <nav className="flex flex-col sm:flex-row items-end sm:items-center gap-2 sm:gap-6">
        <NavLink href="/analysis">{common.nav.analysis}</NavLink>
        <NavLink href="/simulations">{common.nav.simulations}</NavLink>
        <NavLink href="/references">{common.nav.references}</NavLink>
      </nav>
    </header>
  );
}
