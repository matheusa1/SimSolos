"use client";

import { Switch } from "@/components/ui/switch";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import { AverageState, UNAVAILABLE_ID } from "./average-state";
import type { AverageInfo } from "./model/samples-panel-model";

const texts = ptBR.csvImport.samples.average;

const LABEL_ID = "samples-average-label";
const DESCRIPTION_ID = "samples-average-description";

type AverageToggleProps = { average: AverageInfo; onToggle: (on: boolean) => void };

/** Whole-row switch for the average; the active state is spelled out with badge and counts. */
export function AverageToggle({ average, onToggle }: AverageToggleProps) {
  const disabled = !average.available && !average.active;
  const describedBy = disabled ? `${DESCRIPTION_ID} ${UNAVAILABLE_ID}` : DESCRIPTION_ID;
  return (
    <div className={cn("flex min-w-0 flex-col gap-3 rounded-lg border bg-muted/40 p-3", average.active && "border-primary bg-primary/10")}>
      <label htmlFor="samples-average" className="flex min-w-0 cursor-pointer items-center gap-3 has-disabled:cursor-not-allowed">
        <Switch
          id="samples-average"
          checked={average.active}
          disabled={disabled}
          onCheckedChange={onToggle}
          aria-labelledby={LABEL_ID}
          aria-describedby={describedBy}
        />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span id={LABEL_ID} className="text-sm font-semibold">{texts.label}</span>
          <span id={DESCRIPTION_ID} className="text-sm text-muted-foreground">
            {texts.description}
          </span>
        </span>
      </label>
      <AverageState average={average} />
    </div>
  );
}
