"use client";

import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { AuthLink } from "../auth-link";
import { NewPasswordField } from "./account-fields";
import { AuthSubmitButton } from "./auth-submit-button";
import { InvalidResetLink } from "./invalid-reset-link";
import { FocusedFailureAlert, OutcomeAlert, ResultMessage } from "./form-feedback";
import { FormStatus } from "./form-status";
import { useResetPasswordForm } from "./use-reset-password-form";

const texts = ptBR.auth;

export function ResetPasswordForm({ token }: { token: string }) {
  const form = useResetPasswordForm(token);
  if (form.outcome?.status === "invalidLink") return <RefusedLink message={form.outcome.message} />;
  if (form.outcome?.status === "done") return <ResetDone message={form.outcome.message} />;
  return (
    <form onSubmit={form.handleSubmit} noValidate className="flex flex-col gap-4">
      <OutcomeAlert outcome={form.outcome} />
      <NewPasswordField
        label={texts.fields.newPassword}
        value={form.values.password}
        error={form.fieldErrors.password}
        onValueChange={(value) => form.setValue("password", value)}
      />
      <ResetSubmit isPending={form.isPending} errorAnnouncement={form.errorAnnouncement} />
    </form>
  );
}

function RefusedLink({ message }: { message: string }) {
  return <InvalidResetLink alert={<FocusedFailureAlert message={message} />} />;
}

function ResetSubmit({ isPending, errorAnnouncement }: { isPending: boolean; errorAnnouncement: string }) {
  const { submit, submitting } = texts.resetPassword;
  return (
    <>
      <AuthSubmitButton isPending={isPending} label={submit} pendingLabel={submitting} />
      <FormStatus isPending={isPending} message={submitting} errorAnnouncement={errorAnnouncement} />
    </>
  );
}

function ResetDone({ message }: { message: string }) {
  return (
    <>
      <ResultMessage message={message} />
      <AuthLink href={AUTH_ROUTES.login}>{texts.links.goToLogin}</AuthLink>
    </>
  );
}
