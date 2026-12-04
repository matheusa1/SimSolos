"use client";

import { ptBR } from "@/i18n/pt-BR";
import { authClient } from "@/lib/auth-client";
import { submitForgotPassword, type EmailRequestValues } from "../model/email-requests";
import { EmailRequestForm } from "./email-request-form";

const texts = ptBR.auth.forgotPassword;

const submit = (values: EmailRequestValues) => submitForgotPassword(authClient, values);

export function ForgotPasswordForm() {
  return <EmailRequestForm submit={submit} label={texts.submit} pendingLabel={texts.submitting} />;
}
