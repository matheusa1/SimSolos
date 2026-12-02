"use client";

import Link from "next/link";
import { FocusedFailureAlert, ResultMessage } from "@/components/auth/forms/form-feedback";
import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import type { Destination } from "./model/destination";
import { alertMessage } from "./model/outcome-view";
import type { SubmitOutcome } from "./model/submit-outcome";

const { actions, signIn } = ptBR.properties.form;
const LINK_CLASS = "text-sm font-medium text-primary underline underline-offset-4";

/** Refusal of the whole save (not tied to a field); the form and the drawing stay as they were (CA17). */
export function SaveFailure({ outcome }: { outcome?: SubmitOutcome }) {
  const message = alertMessage(outcome);
  if (message === undefined) return null;
  return (
    <>
      <FocusedFailureAlert message={message} />
      <SignInLink needsSignIn={outcome?.status === "needsSignIn"} />
    </>
  );
}

function SignInLink({ needsSignIn }: { needsSignIn: boolean }) {
  if (!needsSignIn) return null;
  return (
    <Link href={AUTH_ROUTES.login} className={LINK_CLASS}>
      {signIn}
    </Link>
  );
}

/** Shown instead of the form when the property was saved from the import wizard (CA15). */
export function ImportReturn({ destination }: { destination: Extract<Destination, { kind: "message" }> }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <ResultMessage message={destination.message} />
      <Link href={destination.href} className={LINK_CLASS}>
        {actions.goToList}
      </Link>
    </div>
  );
}
