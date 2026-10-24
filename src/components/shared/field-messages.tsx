import { ptBR } from "@/i18n/pt-BR";

/** Ids of the hint and error elements of a field, plus the aria-describedby value linking them. */
export function fieldMessageIds(id: string, hint: string | undefined, error: string[] | undefined) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const hasError = (error?.length ?? 0) > 0;
  const describedBy = [hint ? hintId : null, hasError ? errorId : null].filter(Boolean).join(" ");
  return { hintId, errorId, hasError, describedBy: describedBy || undefined };
}

export function RequiredMarker({ required }: { required?: boolean }) {
  if (!required) return null;
  return (
    <span className="text-destructive">
      <span aria-hidden="true">{ptBR.common.requiredMarker}</span>
      <span className="sr-only">{` (${ptBR.common.requiredLabel})`}</span>
    </span>
  );
}

export function FieldHint({ id, hint }: { id: string; hint?: string }) {
  if (!hint) return null;
  return (
    <p id={id} className="text-xs text-muted-foreground">
      {hint}
    </p>
  );
}

export function FieldError({ id, error }: { id: string; error?: string[] }) {
  if (!error || error.length === 0) return null;
  return (
    <div id={id} className="flex flex-col gap-0.5 text-xs text-destructive">
      {error.map((message) => (
        <p key={message}>{message}</p>
      ))}
    </div>
  );
}
