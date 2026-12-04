import { convertPotassiumToCmolc } from "@/agronomy/conversions/potassium";
import { SCALE_ELEMENTS } from "@/interpolation/color-scale";
import type { SamplePoint } from "@/interpolation/types";
import { analysisFieldSchemas, potassiumUnits } from "@/server/schemas/analysis";
import { parseCsvNumber } from "../../model/csv-number";
import type { Sample } from "../../model/sample-types";

type PotassiumUnit = (typeof potassiumUnits)[number];

/** The number typed in the field, only when the analysis would accept it (same bounds). */
function validValue(sample: Sample, element: string): number | undefined {
  const raw = parseCsvNumber(sample.values[element as keyof Sample["values"]] ?? "");
  if (raw === null) return undefined;
  const schema = analysisFieldSchemas[element as keyof typeof analysisFieldSchemas];
  return schema.safeParse(raw).success ? raw : undefined;
}

/** Valid value of one report field, in the unit of its color scale (potassium in cmolc/dm³). */
function numericValue(sample: Sample, element: string): number | undefined {
  const raw = validValue(sample, element);
  if (raw === undefined) return undefined;
  if (element !== "potassium") return raw;
  return convertPotassiumToCmolc(raw, sample.values.potassiumUnit as PotassiumUnit).value;
}

/** Samples that have a position, with one number per scale element (undefined when missing). */
export function toSamplePoints(samples: readonly Sample[]): SamplePoint[] {
  return samples.flatMap((sample) => {
    if (!sample.location) return [];
    const values = Object.fromEntries(SCALE_ELEMENTS.map((element) => [element, numericValue(sample, element)]));
    return [{ id: sample.id, lng: sample.location.lng, lat: sample.location.lat, values }];
  });
}
