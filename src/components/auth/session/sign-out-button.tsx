"use client";

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { PendingStatus } from "../forms/form-status";
import { useSignOut } from "./use-sign-out";

const texts = ptBR.auth.account;

export function SignOutButton() {
  const { signOut, isPending, error } = useSignOut();
  return (
    <>
      <Button variant="outline" onClick={signOut} disabled={isPending} focusableWhenDisabled className="h-10 md:h-8">
        <LogOut aria-hidden="true" />
        <SignOutLabel isPending={isPending} />
      </Button>
      <PendingStatus isPending={isPending} message={texts.signingOut} />
      <SignOutError message={error} />
    </>
  );
}

function SignOutLabel({ isPending }: { isPending: boolean }) {
  if (isPending) return texts.signingOut;
  return texts.signOut;
}

/** The live region is always mounted so the failure is announced. */
function SignOutError({ message }: { message?: string }) {
  return (
    <p role="alert" className="basis-full text-right text-xs text-destructive empty:sr-only">
      {message}
    </p>
  );
}
