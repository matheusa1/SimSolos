"use client";

import { AlertCircle } from "lucide-react";
import { PendingStatus } from "@/components/auth/forms/form-status";
import { PendingLabel } from "@/components/history/actions/pending-label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { useRetry } from "./use-retry";

const texts = ptBR.properties.list;

/** The list could not be loaded: nothing is lost, and the user can try again (CA17). */
export function PropertiesLoadFailure({ retryLabel = texts.retry }: { retryLabel?: string }) {
  const { isPending, retry } = useRetry();
  return (
    <Alert variant="destructive" role="alert">
      <AlertCircle aria-hidden="true" />
      <AlertDescription className="flex flex-col items-start gap-3">
        {texts.unavailable}
        <Button type="button" variant="outline" onClick={retry} disabled={isPending} focusableWhenDisabled className="h-10 md:h-8">
          <PendingLabel isPending={isPending} label={retryLabel} pendingLabel={texts.loading} />
        </Button>
        <PendingStatus isPending={isPending} message={texts.loading} />
      </AlertDescription>
    </Alert>
  );
}
