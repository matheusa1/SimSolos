import { PROPERTIES_ROUTES } from "@/lib/properties-routes";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";

/** A link that looks like a button, tall enough to be tapped. */
export function CreatePropertyLink({ className }: { className?: string }) {
  return (
    <Link href={PROPERTIES_ROUTES.create} className={cn(buttonVariants(), "h-10 md:h-8", className)}>
      {ptBR.properties.list.createAction}
    </Link>
  );
}
