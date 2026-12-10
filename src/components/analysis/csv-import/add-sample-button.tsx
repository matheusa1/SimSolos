import type { Ref } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";

const REASON_ID = "add-sample-disabled-reason";

type Props = {
  onClick: () => void;
  id?: string;
  ref?: Ref<HTMLButtonElement>;
  className?: string;
  blockedReason?: string | null;
  compact?: boolean;
};

/** Visible reason for the disabled button, tied to it by aria-describedby. */
function DisabledReason({ reason }: { reason: string | null }) {
  if (!reason) return null;
  return (
    <p id={REASON_ID} className="text-sm text-muted-foreground">
      {reason}
    </p>
  );
}

/**
 * aria-disabled (not disabled) keeps the button focusable, so its reason is reachable by keyboard;
 * the model ignores the click. The wrapper is always there, so reaching the limit keeps the focus.
 */
export function AddSampleButton({
  className,
  blockedReason = null,
  compact = false,
  ...props
}: Props) {
  const blocked = blockedReason
    ? { "aria-disabled": true, "aria-describedby": REASON_ID }
    : {};
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <Button
        {...props}
        type="button"
        variant="outline"
        {...blocked}
        aria-label={compact ? ptBR.csvImport.samples.add : undefined}
        title={compact ? ptBR.csvImport.samples.add : undefined}
        className={cn(
          "h-10 min-w-0 aria-disabled:opacity-50 md:h-8",
          compact && "w-10 px-0 md:w-8",
        )}
      >
        <Plus aria-hidden="true" />
        {!compact && ptBR.csvImport.samples.add}
      </Button>
      <DisabledReason reason={blockedReason} />
    </div>
  );
}
