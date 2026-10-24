import { ptBR } from "@/i18n/pt-BR";
import { sources, type Source } from "@/reference-data";

function shortCitations(sourceIds: readonly string[]): string {
  const catalog: Partial<Record<string, Source>> = sources;
  return sourceIds.map((id) => catalog[id]?.shortCitation ?? id).join(", ");
}

export function TraceSources({ sourceIds }: { sourceIds?: readonly string[] }) {
  if (!sourceIds || sourceIds.length === 0) return null;
  const citations = shortCitations(sourceIds);

  return (
    <p className="text-xs text-muted-foreground">
      <span className="font-medium">{ptBR.trace.sourcePrefix}</span> {citations}
    </p>
  );
}
