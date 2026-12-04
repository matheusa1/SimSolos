"use client";

import { useId } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { formRefusalMessage, type AccountOutcome } from "../model/outcome-messages";
import { useFocusOnMount } from "./use-focus-on-mount";

const FOCUS_RING = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

/** A failure already there when the page loads: announced as an alert, focus stays put. */
export function PageFailureAlert({ message }: { message: string }) {
  return (
    <Alert variant="destructive">
      <AlertCircle aria-hidden="true" />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

/** The failure of a user action takes focus; being read through it, it is not also an alert. */
export function FocusedFailureAlert({ message }: { message: string }) {
  const ref = useFocusOnMount();
  const messageId = useId();
  return (
    <Alert ref={ref} tabIndex={-1} role="group" aria-labelledby={messageId} variant="destructive" className={FOCUS_RING}>
      <AlertCircle aria-hidden="true" />
      <AlertDescription id={messageId}>{message}</AlertDescription>
    </Alert>
  );
}

/** Success message that replaces a form; takes focus so it is read and Tab goes on from it. */
export function ResultMessage({ message }: { message: string }) {
  const ref = useFocusOnMount();
  const messageId = useId();
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="group"
      aria-labelledby={messageId}
      className={`flex min-w-0 items-start gap-2 rounded-lg border border-border bg-muted p-3 text-sm ${FOCUS_RING}`}
    >
      <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
      <p id={messageId} className="min-w-0 wrap-anywhere">
        {message}
      </p>
    </div>
  );
}

/** Renders the alert only for outcomes that refuse the whole form. */
export function OutcomeAlert({ outcome }: { outcome: AccountOutcome | undefined }) {
  const message = formRefusalMessage(outcome);
  if (message === undefined) return null;
  return <FocusedFailureAlert message={message} />;
}
