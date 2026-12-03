import { ptBR } from "@/i18n/pt-BR";
import type { MapPointField, MapPointFieldError } from "./validate-map-point";

export type MapPointErrorMessages = Partial<Record<MapPointField, string>>;

const t = ptBR.common.map;

const messages: Record<MapPointField, Record<MapPointFieldError, string>> = {
  name: { required: t.nameRequired, invalid: t.nameRequired },
  x: { required: t.longitudeRequired, invalid: t.longitudeInvalid },
  y: { required: t.latitudeRequired, invalid: t.latitudeInvalid },
};

export function toMapPointErrorMessages(
  errors: Partial<Record<MapPointField, MapPointFieldError>>,
): MapPointErrorMessages {
  const entries = Object.entries(errors) as [MapPointField, MapPointFieldError][];
  return Object.fromEntries(entries.map(([field, error]) => [field, messages[field][error]]));
}
