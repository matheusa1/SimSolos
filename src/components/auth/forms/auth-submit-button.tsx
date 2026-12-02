import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type AuthSubmitButtonProps = { isPending: boolean; label: string; pendingLabel: string };

/** Stays focusable while pending, so keyboard focus is not lost during the request. */
export function AuthSubmitButton({ isPending, label, pendingLabel }: AuthSubmitButtonProps) {
  return (
    <Button type="submit" disabled={isPending} focusableWhenDisabled className="h-10 w-full md:h-8">
      <ButtonContent isPending={isPending} label={label} pendingLabel={pendingLabel} />
    </Button>
  );
}

function ButtonContent({ isPending, label, pendingLabel }: AuthSubmitButtonProps) {
  if (!isPending) return label;
  return (
    <>
      <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
      {pendingLabel}
    </>
  );
}
