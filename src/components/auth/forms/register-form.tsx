"use client";

import { ptBR } from "@/i18n/pt-BR";
import { authClient } from "@/lib/auth-client";
import { submitSignUp, type SignUpValues } from "../model/sign-up";
import { EmailField, NameField, NewPasswordField } from "./account-fields";
import { AuthSubmitButton } from "./auth-submit-button";
import { OutcomeAlert, ResultMessage } from "./form-feedback";
import { FormStatus } from "./form-status";
import { useAuthForm } from "./use-auth-form";

const texts = ptBR.auth;
const EMPTY: SignUpValues = { name: "", email: "", password: "" };

type RegisterFormState = ReturnType<typeof useRegisterForm>;

function useRegisterForm() {
  return useAuthForm(EMPTY, (values: SignUpValues) => submitSignUp(authClient, values));
}

export function RegisterForm() {
  const form = useRegisterForm();
  if (form.outcome?.status === "checkEmail") return <ResultMessage message={form.outcome.message} />;
  return (
    <form onSubmit={form.handleSubmit} noValidate className="flex flex-col gap-4">
      <OutcomeAlert outcome={form.outcome} />
      <RegisterFields form={form} />
      <AuthSubmitButton isPending={form.isPending} label={texts.signUp.submit} pendingLabel={texts.signUp.submitting} />
      <FormStatus
        isPending={form.isPending}
        message={texts.signUp.submitting}
        errorAnnouncement={form.errorAnnouncement}
      />
    </form>
  );
}

function RegisterFields({ form: { values, fieldErrors, setValue } }: { form: RegisterFormState }) {
  return (
    <>
      <NameField value={values.name} error={fieldErrors.name} onValueChange={(value) => setValue("name", value)} />
      <EmailField value={values.email} error={fieldErrors.email} onValueChange={(value) => setValue("email", value)} />
      <NewPasswordField
        label={texts.fields.password}
        value={values.password}
        error={fieldErrors.password}
        onValueChange={(value) => setValue("password", value)}
      />
    </>
  );
}
