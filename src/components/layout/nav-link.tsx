"use client";

import { ExternalLink } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ptBR } from "@/i18n/pt-BR";
import { opensInNewTab } from "./model/nav-target";

interface NavLinkProps {
  href: string;
  children: React.ReactNode;
  /** Pages this link leaves open, by opening in a new tab when followed from them. */
  newTabFrom?: readonly string[];
}

const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" } as const;

export function NavLink({ href, children, newTabFrom }: NavLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === href;
  const newTab = opensInNewTab(pathname, newTabFrom);

  return (
    <Link
      href={href}
      {...(newTab ? NEW_TAB : {})}
      className="inline-flex items-center gap-1 py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:underline underline-offset-8"
      aria-current={isActive ? "page" : undefined}
    >
      {children}
      <NewTabHint show={newTab} />
    </Link>
  );
}

function NewTabHint({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <>
      <ExternalLink aria-hidden="true" className="size-3.5" />
      <span className="sr-only">{ptBR.common.nav.opensInNewTab}</span>
    </>
  );
}
