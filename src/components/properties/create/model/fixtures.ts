import type { DrawState } from "@/components/properties/model/draw-state";
import type { FormValues } from "./form-values";

export const VALID_VALUES: FormValues = { name: "Sítio Boa Vista", municipality: "Lavras", notes: "Talhão 1" };

export const CLOSED_SQUARE: DrawState = {
  vertices: [
    [-45, -21],
    [-45, -20.9],
    [-44.9, -20.9],
    [-44.9, -21],
  ],
  closed: true,
};

/** A closed "bow tie": its edges cross. */
export const BOW_TIE: DrawState = {
  vertices: [
    [0, 0],
    [1, 1],
    [1, 0],
    [0, 1],
  ],
  closed: true,
};
