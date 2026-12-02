"use client";

import type { EmailRequestValues, ForgotPasswordOutcome, ResendConfirmationOutcome } from "../model/email-requests";
import { emailSuccessMessage } from "../model/outcome-messages";
import { EmailField } from "./account-fields";
import { AuthSubmitButton } from "./auth-submit-button";
import { OutcomeAlert, ResultMessage } from "./form-feedback";
import { FormStatus } from "./form-status";
import { useAuthForm } from "./use-auth-form";

type EmailRequestFormProps = {
  submit: (values: EmailRequestValues) => Promise<ForgotPasswordOutcome | ResendConfirmationOutcome>;
  label: string;
  pendingLabel: string;
};

/** Form that only takes an e-mail; the answer never reveals whether it has an account. */
export function EmailRequestForm({ submit, label, pendingLabel }: EmailRequestFormProps) {
  const form = useAuthForm({ email: "" }, submit);
  const success = emailSuccessMessage(form.outcome);
  if (success !== undefined) return <ResultMessage message={success} />;
  return (
    <form onSubmit={form.handleSubmit} noValidate className="flex flex-col gap-4">
      <OutcomeAlert outcome={form.outcome} />
      <EmailField
        value={form.values.email}
        error={form.fieldErrors.email}
        onValueChange={(value) => form.setValue("email", value)}
      />
      <AuthSubmitButton isPending={form.isPending} label={label} pendingLabel={pendingLabel} />
      <FormStatus isPending={form.isPending} message={pendingLabel} errorAnnouncement={form.errorAnnouncement} />
    </form>
  );
}
