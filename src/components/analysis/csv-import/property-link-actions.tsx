import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { PROPERTIES_ROUTES } from "@/lib/properties-routes";
import { cn } from "@/lib/utils";
import { ptBR } from "@/i18n/pt-BR";
import { TALL_BUTTON } from "./property-link-styles";

const texts = ptBR.properties.link;
const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" } as const;

function NewTabLabel({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <ExternalLink aria-hidden="true" />
      <span className="sr-only">{texts.opensInNewTab}</span>
    </>
  );
}

/** Opens the creation form in a new tab, so the import in progress is not lost (CA15). */
export function CreatePropertyAction({ variant }: { variant: "default" | "outline" }) {
  return (
    <Link href={`${PROPERTIES_ROUTES.create}?from=import`} {...NEW_TAB} className={cn(buttonVariants({ variant }), TALL_BUTTON)}>
      <NewTabLabel>{texts.createAction}</NewTabLabel>
    </Link>
  );
}

export function RefreshAction({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <Button type="button" variant="outline" onClick={onClick} className={TALL_BUTTON}>
      {label}
    </Button>
  );
}

export function SignInAction() {
  return (
    <Link href={AUTH_ROUTES.login} {...NEW_TAB} className={cn(buttonVariants(), TALL_BUTTON)}>
      <NewTabLabel>{texts.signIn}</NewTabLabel>
    </Link>
  );
}
