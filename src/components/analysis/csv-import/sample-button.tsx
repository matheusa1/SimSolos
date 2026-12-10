"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ptBR } from "@/i18n/pt-BR";
import type { SampleOption } from "./model/samples-panel-model";
import { SampleStatusMark } from "./sample-status-mark";

type SampleButtonProps = {
  option: SampleOption;
  selected: boolean;
  onSelect: (id: string) => void;
};

function CheckMark({ selected }: { selected: boolean }) {
  if (!selected) return null;
  return <Check aria-hidden="true" />;
}

export function isTextTruncated(scrollWidth: number, clientWidth: number) {
  return scrollWidth > clientWidth;
}

export function sampleButtonAccessibleName(
  name: string,
  status: SampleOption["status"],
) {
  if (status === "ok") return name;
  const statusName = ptBR.csvImport.samples.status[status];
  return `${name}, ${statusName}`;
}

function SampleName({ name }: { name: string }) {
  const nameRef = useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = useState(false);

  useEffect(() => {
    const element = nameRef.current;
    if (!element) return;

    const updateTruncation = () =>
      setTruncated(isTextTruncated(element.scrollWidth, element.clientWidth));

    const observer = new ResizeObserver(updateTruncation);
    observer.observe(element);
    return () => observer.disconnect();
  }, [name, truncated]);

  const className = "max-w-48 min-w-0 truncate";
  if (!truncated) {
    return (
      <span ref={nameRef} className={className}>
        {name}
      </span>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger render={<span ref={nameRef} className={className} />}>
        {name}
      </TooltipTrigger>
      <TooltipContent>{name}</TooltipContent>
    </Tooltip>
  );
}

/** One pill per sample; the selected one is filled, has a check and `aria-pressed`. */
export function SampleButton({
  option,
  selected,
  onSelect,
}: SampleButtonProps) {
  return (
    <Button
      type="button"
      variant={selected ? "default" : "outline"}
      aria-pressed={selected}
      aria-label={sampleButtonAccessibleName(option.name, option.status)}
      onClick={() => onSelect(option.value)}
      className={cn(
        "h-10 max-w-full min-w-0 gap-1.5 md:h-8",
        selected && "font-semibold",
      )}
    >
      <CheckMark selected={selected} />
      <SampleName name={option.name} />
      <SampleStatusMark status={option.status} selected={selected} />
    </Button>
  );
}
