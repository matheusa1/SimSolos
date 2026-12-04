"use client";

import { ptBR } from "@/i18n/pt-BR";
import { authClient } from "@/lib/auth-client";
import { submitResendConfirmation } from "../model/email-requests";
import { AuthSubmitButton } from "./auth-submit-button";
import { FocusedFailureAlert, OutcomeAlert, ResultMessage } from "./form-feedback";
import { PendingStatus } from "./form-status";
import { useAuthForm } from "./use-auth-form";

const texts = ptBR.auth.resendConfirmation;

/** Sign-in refused for an unconfirmed account: explains why and offers a new link (CA07). */
export function UnverifiedNotice({ email, message }: { email: string; message: string }) {
  return (
    <div className="flex flex-col gap-3">
      <FocusedFailureAlert message={message} />
      <ResendButtonForm email={email} />
    </div>
  );
}

function ResendButtonForm({ email }: { email: string }) {
  const form = useAuthForm({ email }, (values) => submitResendConfirmation(authClient, values));
  if (form.outcome?.status === "sent") return <ResultMessage message={form.outcome.message} />;
  return (
    <form onSubmit={form.handleSubmit} className="flex flex-col gap-3">
      <OutcomeAlert outcome={form.outcome} />
      <AuthSubmitButton isPending={form.isPending} label={texts.submit} pendingLabel={texts.submitting} />
      <PendingStatus isPending={form.isPending} message={texts.submitting} />
    </form>
  );
}
