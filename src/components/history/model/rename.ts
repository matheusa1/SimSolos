import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { ANALYSIS_NAME_MAX_LENGTH, normalizeAnalysisName } from "@/server/history/fields";

export type NameValidation = { ok: true; name: string | null } | { ok: false; message: string };

/** Same rule as the server: trimmed, blank erases the name (CA16). */
export function validateName(raw: string): NameValidation {
  const normalized = normalizeAnalysisName(raw);
  if (normalized.ok) return { ok: true, name: normalized.value };
  return { ok: false, message: fillTemplate(ptBR.history.rename.tooLong, { max: ANALYSIS_NAME_MAX_LENGTH }) };
}
