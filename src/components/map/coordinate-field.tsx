import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type CoordinateFieldProps = Omit<ComponentProps<"input">, "id" | "onChange"> & {
  id: string;
  label: string;
  onValueChange: (value: string) => void;
  error?: string;
  hint?: string;
};

export function CoordinateField({ id, label, onValueChange, error, hint, ...inputProps }: CoordinateFieldProps) {
  const hintId = hint ? `${id}-hint` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ");
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        {...inputProps}
        id={id}
        onChange={(event) => onValueChange(event.currentTarget.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
      />
      <FieldMessage id={hintId} text={hint} className="text-muted-foreground" />
      <FieldMessage id={errorId} text={error} className="text-destructive" />
    </div>
  );
}

function FieldMessage({ id, text, className }: { id: string | null; text?: string; className: string }) {
  if (!id) return null;
  return <p id={id} className={cn("text-xs", className)}>{text}</p>;
}
