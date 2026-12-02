"use client";

import Link from "next/link";
import { UserRound } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { cn } from "@/lib/utils";
import { SignOutButton } from "./sign-out-button";
import { useAccountState } from "./use-account-state";

const texts = ptBR.auth.account;

/** Account area of the topbar. Its size is reserved so resolving the session shifts nothing. */
export function AccountMenu() {
  return (
    <div role="group" aria-label={texts.label} className="flex min-h-10 min-w-0 flex-wrap items-center justify-end gap-x-2 lg:w-56 lg:shrink-0">
      <AccountContent />
    </div>
  );
}

function AccountContent() {
  const account = useAccountState();
  if (account.status === "loading") return <AccountPlaceholder />;
  if (account.status === "anonymous") return <GuestLinks />;
  return <ConnectedAccount name={account.name} />;
}

function AccountPlaceholder() {
  return (
    <>
      <span aria-hidden="true" className="h-8 w-40 animate-pulse motion-reduce:animate-none rounded-lg bg-muted" />
      <span className="sr-only">{texts.loading}</span>
    </>
  );
}

function GuestLinks() {
  return (
    <>
      <Link href={AUTH_ROUTES.register} className={cn(buttonVariants({ variant: "ghost" }), "h-10 md:h-8")}>
        {texts.register}
      </Link>
      <Link href={AUTH_ROUTES.login} className={cn(buttonVariants({ variant: "outline" }), "h-10 md:h-8")}>
        {texts.signIn}
      </Link>
    </>
  );
}

function ConnectedAccount({ name }: { name: string }) {
  return (
    <>
      <p className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-sm">
        <UserRound aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <span className="sr-only">{`${texts.connectedAs} `}</span>
        <span className="min-w-0 font-medium wrap-anywhere">{name}</span>
      </p>
      <SignOutButton />
    </>
  );
}
