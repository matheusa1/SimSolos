"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SampleOption } from "./model/samples-panel-model";
import { SampleStatusMark } from "./sample-status-mark";

type SampleButtonProps = { option: SampleOption; selected: boolean; onSelect: (id: string) => void };

function CheckMark({ selected }: { selected: boolean }) {
  if (!selected) return null;
  return <Check aria-hidden="true" />;
}

/** One pill per sample; the selected one is filled, has a check and `aria-pressed`. */
export function SampleButton({ option, selected, onSelect }: SampleButtonProps) {
  return (
    <Button
      type="button"
      variant={selected ? "default" : "outline"}
      aria-pressed={selected}
      title={option.name}
      onClick={() => onSelect(option.value)}
      className={cn("h-10 max-w-full min-w-0 gap-1.5 md:h-8", selected && "font-semibold")}
    >
      <CheckMark selected={selected} />
      <span className="max-w-48 min-w-0 truncate">{option.name}</span>
      <SampleStatusMark status={option.status} selected={selected} />
    </Button>
  );
}
