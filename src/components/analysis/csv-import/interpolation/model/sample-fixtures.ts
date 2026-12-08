import { initialAnalysisValues } from "../../../analysis-form-model";
import type { Sample } from "../../model/sample-types";

/** Test helper: a sample with the given report fields; positioned unless `location` is null. */
export function makeSample(
  id: string,
  fields: Partial<Sample["values"]> = {},
  location: Sample["location"] = { lng: -50, lat: -20 },
): Sample {
  return {
    id,
    name: `Plot ${id}`,
    values: { ...initialAnalysisValues(), ...fields },
    origin: "csv",
    calculated: [],
    status: "ok",
    location,
  };
}
