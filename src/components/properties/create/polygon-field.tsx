"use client";

import { useId } from "react";
import { PolygonDrawMapLazy } from "@/components/properties/draw/polygon-draw-map-lazy";
import type { DrawState } from "@/components/properties/model/draw-state";
import { FieldError, FieldHint, RequiredMarker, fieldMessageIds } from "@/components/shared/field-messages";
import { ptBR } from "@/i18n/pt-BR";
import { FIELD_IDS } from "./field-ids";

const { polygon } = ptBR.properties.form;
const FOCUS_RING = "rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

type PolygonFieldProps = { value: DrawState; onChange: (next: DrawState) => void; error?: string; disabled: boolean };

/** The drawing area: a focusable group, so a refusal can send focus here and read the error (CA07). */
export function PolygonField({ value, onChange, error, disabled }: PolygonFieldProps) {
  const labelId = useId();
  const errors = error ? [error] : [];
  const { hintId, errorId, describedBy } = fieldMessageIds(FIELD_IDS.polygon, polygon.hint, errors);
  return (
    <div id={FIELD_IDS.polygon} tabIndex={-1} role="group" aria-labelledby={labelId} aria-describedby={describedBy} className={`flex flex-col gap-1.5 ${FOCUS_RING}`}>
      <p id={labelId} className="text-sm font-medium">
        {polygon.label}
        <RequiredMarker required />
      </p>
      <FieldHint id={hintId} hint={polygon.hint} />
      <PolygonDrawMapLazy value={value} onChange={onChange} disabled={disabled} />
      <FieldError id={errorId} error={errors} />
    </div>
  );
}
