"use client";

import { ptBR } from "@/i18n/pt-BR";
import { authClient } from "@/lib/auth-client";
import { submitResendConfirmation, type EmailRequestValues } from "../model/email-requests";
import { EmailRequestForm } from "./email-request-form";

const texts = ptBR.auth.resendConfirmation;

const submit = (values: EmailRequestValues) => submitResendConfirmation(authClient, values);

export function ResendConfirmationForm() {
  return <EmailRequestForm submit={submit} label={texts.submit} pendingLabel={texts.submitting} />;
}
