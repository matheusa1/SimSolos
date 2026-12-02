"use client";

import { ptBR } from "@/i18n/pt-BR";
import { CurrentPasswordField, EmailField } from "./account-fields";
import { AuthSubmitButton } from "./auth-submit-button";
import { OutcomeAlert, ResultMessage } from "./form-feedback";
import { FormStatus } from "./form-status";
import { UnverifiedNotice } from "./unverified-notice";
import { useSignInForm, type SignInFormState } from "./use-sign-in-form";

const texts = ptBR.auth.signIn;

/** The unverified notice has its own form, so it sits outside the sign-in one. */
export function LoginForm() {
  const form = useSignInForm();
  if (form.outcome?.status === "signedIn") return <ResultMessage message={texts.signedIn} />;
  return (
    <div className="flex flex-col gap-4">
      <SignInUnverified outcome={form.outcome} />
      <form onSubmit={form.handleSubmit} noValidate className="flex flex-col gap-4">
        <OutcomeAlert outcome={form.outcome} />
        <SignInFields form={form} />
        <AuthSubmitButton isPending={form.isPending} label={texts.submit} pendingLabel={texts.submitting} />
        <FormStatus isPending={form.isPending} message={texts.submitting} errorAnnouncement={form.errorAnnouncement} />
      </form>
    </div>
  );
}

function SignInUnverified({ outcome }: { outcome: SignInFormState["outcome"] }) {
  if (outcome?.status !== "unverified") return null;
  return <UnverifiedNotice email={outcome.email} message={outcome.message} />;
}

function SignInFields({ form: { values, fieldErrors, setValue } }: { form: SignInFormState }) {
  return (
    <>
      <EmailField value={values.email} error={fieldErrors.email} onValueChange={(value) => setValue("email", value)} />
      <CurrentPasswordField
        value={values.password}
        error={fieldErrors.password}
        onValueChange={(value) => setValue("password", value)}
      />
    </>
  );
}
