import { BookOpen, FlaskConical, SlidersHorizontal } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { HomeActionCard } from "@/components/home/home-action-card";
import { HomeHero } from "@/components/home/home-hero";
import { HomeSteps } from "@/components/home/home-steps";
import { Disclaimer } from "@/components/shared/disclaimer";
import { ptBR } from "@/i18n/pt-BR";

const { actions } = ptBR.home;

export default function Home() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-8 md:gap-10">
        <HomeHero />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
          <HomeActionCard
            icon={FlaskConical}
            title={actions.analysis.title}
            description={actions.analysis.description}
            cta={actions.analysis.cta}
            href="/analysis"
          />
          <HomeActionCard
            icon={SlidersHorizontal}
            title={actions.simulations.title}
            description={actions.simulations.description}
            cta={actions.simulations.cta}
            href="/simulations"
            variant="outline"
          />
          <HomeActionCard
            icon={BookOpen}
            title={actions.references.title}
            description={actions.references.description}
            cta={actions.references.cta}
            href="/references"
            variant="outline"
          />
        </div>
        <HomeSteps />
        <Disclaimer kind="support" />
      </div>
    </PageContainer>
  );
}
