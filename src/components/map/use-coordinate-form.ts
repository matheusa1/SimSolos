import { useState, type FormEvent } from "react";
import type { MapPoint } from "./map-point";
import { toMapPointErrorMessages, type MapPointErrorMessages } from "./map-point-error-messages";
import { validateMapPoint, type MapPointField } from "./validate-map-point";

export function useCoordinateForm(onPoint: (point: MapPoint) => void) {
  const [values, setValues] = useState<Record<MapPointField, string>>({ name: "", x: "", y: "" });
  const [errors, setErrors] = useState<MapPointErrorMessages>({});

  function setValue(field: MapPointField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateMapPoint(values.name, values.x, values.y);
    setErrors(result.ok ? {} : toMapPointErrorMessages(result.errors));
    if (result.ok) onPoint(result.point);
  }

  return { values, errors, setValue, handleSubmit };
}
