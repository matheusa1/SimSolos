import { CoordinateForm } from "@/components/map/coordinate-form";
import type { MapPoint } from "@/components/map/map-point";
import { ptBR } from "@/i18n/pt-BR";

const texts = ptBR.common.map;
const HEADING_ID = "coordinate-search-heading";

export function CoordinateSearch({ onPoint }: { onPoint: (point: MapPoint) => void }) {
  return (
    <section aria-labelledby={HEADING_ID} className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id={HEADING_ID} className="font-semibold">{texts.title}</h2>
        <p className="text-sm text-muted-foreground">{texts.description}</p>
      </div>
      <CoordinateForm onPoint={onPoint} />
    </section>
  );
}
