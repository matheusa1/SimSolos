import type { Ref } from "react";
import { BLOCKED_BUTTON_CLASS } from "@/lib/blocked-button-class";
import { ChangeFailure } from "@/components/account-data/change-failure";
import { PendingStatus } from "@/components/auth/forms/form-status";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import { MappingNameField } from "./mapping-name-field";
import type { SaveMappingForm as FormState, SaveStatus } from "./use-save-mapping-form";

const texts = ptBR.csvImport.finish.saveMapping;
const MESSAGE_ID = "csv-save-message";
const BUTTON_CLASS = cn("h-10 md:h-8", BLOCKED_BUTTON_CLASS);

function Idle() {
  return null;
}

function Empty() {
  return (
    <p id={MESSAGE_ID} role="alert" className="text-sm text-destructive">
      {texts.nameRequired}
    </p>
  );
}

function Exists({ form }: { form: FormState }) {
  return (
    <Alert id={MESSAGE_ID} role="alert" className="gap-2">
      <p>{texts.replaceQuestion}</p>
      <div className="flex gap-2">
        <Button type="button" className={BUTTON_CLASS} onClick={form.replace} disabled={form.isSaving} focusableWhenDisabled>
          {texts.replace}
        </Button>
        <Button type="button" variant="outline" className={BUTTON_CLASS} onClick={form.keep} disabled={form.isSaving} focusableWhenDisabled>
          {texts.keep}
        </Button>
      </div>
    </Alert>
  );
}

const MESSAGES: Record<SaveStatus, (props: { form: FormState }) => React.ReactNode> = {
  idle: Idle,
  empty: Empty,
  exists: Exists,
  saved: Idle,
};

const DESCRIBED: Partial<Record<SaveStatus, string>> = { empty: MESSAGE_ID, exists: MESSAGE_ID };

/** Always rendered (empty at first) so assistive tech announces the text when it changes. */
function SavedStatus({ saved }: { saved: boolean }) {
  const text = saved ? texts.saved : "";
  return (
    <p role="status" className="text-sm">
      {text}
    </p>
  );
}

export function SaveMappingForm({ form, nameRef }: { form: FormState; nameRef: Ref<HTMLInputElement> }) {
  const Message = MESSAGES[form.status];
  return (
    <form onSubmit={form.handleSubmit} noValidate className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">{texts.title}</h3>
      <MappingNameField form={form} nameRef={nameRef} describedBy={DESCRIBED[form.status]} />
      <Message form={form} />
      <ChangeFailure message={form.failure} />
      <SavedStatus saved={form.status === "saved"} />
      <PendingStatus isPending={form.isSaving} message={ptBR.accountData.saving} />
    </form>
  );
}
