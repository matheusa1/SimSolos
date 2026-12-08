import { ptBR } from "@/i18n/pt-BR";
import { MAX_SAMPLING_NAME } from "@/server/sampling/types";
import { cutText } from "./text-cut";

/** Name a new sampling is saved with: its file name, or a generic one when built by hand (CA07). */
export function defaultSamplingName(fileName: string | null): string {
  const trimmed = fileName?.trim() ?? "";
  return trimmed === "" ? ptBR.csvImport.samples.defaultSamplingName : cutText(trimmed, MAX_SAMPLING_NAME);
}
