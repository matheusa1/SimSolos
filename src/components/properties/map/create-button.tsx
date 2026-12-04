import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CreateButtonProps = { label: string; onClick: () => void; className?: string; ariaLabel?: string };

export function CreateButton({ label, onClick, className, ariaLabel }: CreateButtonProps) {
  return (
    <Button type="button" onClick={onClick} aria-label={ariaLabel} className={cn("h-10 md:h-8", className)}>
      {label}
    </Button>
  );
}
