"use client";

import Link from "next/link";
import { PendingStatus } from "@/components/auth/forms/form-status";
import { FocusedFailureAlert } from "@/components/auth/forms/form-feedback";
import { PendingLabel } from "@/components/history/actions/pending-label";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { fillTemplate } from "@/lib/format";
import type { DeletionFailure } from "./model/delete-outcome";
import type { useDeleteProperty } from "./use-delete-property";

const texts = ptBR.properties.list.deleteDialog;

type Deletion = ReturnType<typeof useDeleteProperty>;

export function DeleteConfirmation({ name, deletion }: { name: string; deletion: Deletion }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle className="wrap-anywhere">{fillTemplate(texts.title, { name })}</DialogTitle>
        <DialogDescription>{texts.description}</DialogDescription>
      </DialogHeader>
      <Failure failure={deletion.failure} />
      <ConfirmationButtons deletion={deletion} />
      <PendingStatus isPending={deletion.isPending} message={texts.submitting} />
    </>
  );
}

function Failure({ failure }: { failure?: DeletionFailure }) {
  if (!failure) return null;
  return (
    <>
      <FocusedFailureAlert message={failure.message} />
      <SignInLink needsSignIn={failure.needsSignIn} />
    </>
  );
}

function SignInLink({ needsSignIn }: { needsSignIn: boolean }) {
  if (!needsSignIn) return null;
  return (
    <Link href={AUTH_ROUTES.login} className="text-sm font-medium text-primary underline underline-offset-4">
      {texts.signIn}
    </Link>
  );
}

/** Cancel comes first in the document, so it is what takes focus when the dialog opens. */
function ConfirmationButtons({ deletion }: { deletion: Deletion }) {
  const cancel = <Button type="button" variant="outline" disabled={deletion.isPending} className="h-10 md:h-8" />;
  return (
    <DialogFooter>
      <DialogClose render={cancel}>{texts.cancel}</DialogClose>
      <Button variant="destructive" onClick={deletion.confirm} disabled={deletion.isPending} focusableWhenDisabled className="h-10 md:h-8">
        <PendingLabel isPending={deletion.isPending} label={texts.confirm} pendingLabel={texts.submitting} />
      </Button>
    </DialogFooter>
  );
}
