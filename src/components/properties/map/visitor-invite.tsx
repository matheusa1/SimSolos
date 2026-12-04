import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { cn } from "@/lib/utils";

const texts = ptBR.propertiesMap.visitor;

/** Takes the place of the list and of creating for visitors (CA12). */
export function VisitorInvite() {
  return (
    <Card className="self-start">
      <CardContent className="flex flex-col items-start gap-3">
        <h2 className="text-lg font-semibold">{texts.title}</h2>
        <p className="text-sm text-muted-foreground">{texts.description}</p>
        <Link href={AUTH_ROUTES.login} className={cn(buttonVariants(), "h-10 w-full md:h-8")}>
          {texts.signIn}
        </Link>
      </CardContent>
    </Card>
  );
}
