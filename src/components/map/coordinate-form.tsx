"use client";

import { useId, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import { CoordinateField } from "./coordinate-field";
import type { MapPoint } from "./map-point";
import { useCoordinateForm } from "./use-coordinate-form";
import type { MapPointField } from "./validate-map-point";

type FieldProps = ComponentProps<typeof CoordinateField>;
type FieldConfig = Pick<FieldProps, "label" | "placeholder" | "autoComplete" | "inputMode" | "hint"> & {
  field: MapPointField;
  className?: string;
};
type FieldsState = Omit<ReturnType<typeof useCoordinateForm>, "handleSubmit">;

const t = ptBR.common.map;
const coordinate = { inputMode: "decimal", hint: t.coordinateHint } as const;
const fields: readonly FieldConfig[] = [
  { field: "name", label: t.name, placeholder: t.namePlaceholder, autoComplete: "off", className: "@sm:col-span-2" },
  { field: "x", label: t.longitude, placeholder: t.longitudePlaceholder, ...coordinate },
  { field: "y", label: t.latitude, placeholder: t.latitudePlaceholder, ...coordinate },
];

function CoordinateFields({ values, errors, setValue }: FieldsState) {
  const idPrefix = useId();
  return fields.map(({ field, className, ...props }) => (
    <div key={field} className={cn("min-w-0", className)}>
      <CoordinateField
        {...props}
        id={`${idPrefix}-${field}`}
        value={values[field]}
        error={errors[field]}
        onValueChange={(value) => setValue(field, value)}
      />
    </div>
  ));
}

export function CoordinateForm({ onPoint }: { onPoint: (point: MapPoint) => void }) {
  const { handleSubmit, ...state } = useCoordinateForm(onPoint);
  return (
    // Container queries: the form follows its column width, not the viewport.
    <form className="@container" onSubmit={handleSubmit} noValidate>
      <div className="grid gap-3 @sm:grid-cols-2">
        <CoordinateFields {...state} />
        <Button type="submit" className="w-full @sm:col-span-2 @sm:w-auto @sm:justify-self-end">
          {t.showPoint}
        </Button>
      </div>
    </form>
  );
}
