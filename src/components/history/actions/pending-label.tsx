import { Loader2 } from "lucide-react";

type PendingLabelProps = { isPending: boolean; label: string; pendingLabel: string };

export function PendingLabel({ isPending, label, pendingLabel }: PendingLabelProps) {
  if (!isPending) return label;
  return (
    <>
      <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
      {pendingLabel}
    </>
  );
}
