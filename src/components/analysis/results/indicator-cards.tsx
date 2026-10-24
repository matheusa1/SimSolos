import type { Indicators } from "@/agronomy/indicators";
import { StatCard } from "@/components/shared/stat-card";
import { ptBR } from "@/i18n/pt-BR";
import { indicatorCards } from "./results-view-model";

export function IndicatorCards({ indicators }: { indicators: Indicators }) {
  const cards = indicatorCards(indicators);

  return (
    <section aria-labelledby="results-indicators-title">
      <h3 id="results-indicators-title" className="sr-only">
        {ptBR.analysis.results.indicators.title}
      </h3>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <li key={card.key} className="flex flex-col *:flex-1">
            <StatCard label={card.label} value={card.value} unit={card.unit} formula={card.formula} />
          </li>
        ))}
      </ul>
    </section>
  );
}
