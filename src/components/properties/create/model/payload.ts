import { toGeoJsonPolygon, type DrawState } from "@/components/properties/model/draw-state";
import type { FormValues } from "./form-values";

/** Body sent to the server: raw texts (the server trims and validates) and the closed polygon, if any. */
export function buildPayload(values: FormValues, draw: DrawState) {
  return { name: values.name, municipality: values.municipality, notes: values.notes, polygon: toGeoJsonPolygon(draw) };
}

export type PropertyPayload = ReturnType<typeof buildPayload>;
