import { ptBR } from "@/i18n/pt-BR";
import { PageFailureAlert } from "./forms/form-feedback";
import { ResendConfirmationForm } from "./forms/resend-confirmation-form";
import type { ConfirmationLink } from "./model/link-params";
import { ConfirmedEmailStatus } from "./session/confirmed-email-status";

export function ConfirmEmailContent({ link }: { link: ConfirmationLink }) {
  if (link.status === "confirmed") return <ConfirmedEmailStatus />;
  return (
    <>
      <PageFailureAlert message={link.message} />
      <p className="text-sm text-muted-foreground">{ptBR.auth.resendConfirmation.description}</p>
      <ResendConfirmationForm />
    </>
  );
}
