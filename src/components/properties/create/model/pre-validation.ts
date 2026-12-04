import type { DrawState } from "@/components/properties/model/draw-state";
import { drawSummary } from "@/components/properties/model/draw-summary";
import type { PropertyFieldErrors, PropertyInputErrorCode } from "@/server/properties/property-input";
import type { FormValues } from "./form-values";

const MIN_VERTICES = 3;

function polygonError(draw: DrawState): PropertyInputErrorCode | null {
  const count = draw.vertices.length;
  if (count === 0) return "polygon.required";
  if (count < MIN_VERTICES) return "polygon.tooFewVertices";
  if (drawSummary(draw).selfIntersecting) return "polygon.selfIntersecting";
  if (!draw.closed) return "polygon.notClosed";
  return null;
}

/** Cheap checks before the request, with the same codes the server answers with (CA07, CA08). */
export function preValidate(values: FormValues, draw: DrawState): PropertyFieldErrors {
  const errors: PropertyFieldErrors = {};
  if (values.name.trim() === "") errors.name = ["name.required"];
  const polygon = polygonError(draw);
  if (polygon) errors.polygon = [polygon];
  return errors;
}
