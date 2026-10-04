"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ptBR } from "@/i18n/pt-BR";
import type { ProductKind } from "@/reference-data";
import { SimulationPanel } from "./simulation-panel";

const texts = ptBR.simulations;

const TAB_ORDER: readonly ProductKind[] = ["phosphorus", "potassium", "lime", "gypsum"];

/** Panels stay mounted (`keepMounted`) so each tab keeps its own inputs, products and result. */
export function SimulationsView() {
  return (
    <Tabs defaultValue={TAB_ORDER[0]} className="gap-4 md:gap-6">
      <TabsList aria-label={texts.tabsLabel} className="grid h-auto w-full grid-cols-2 sm:flex sm:h-8 sm:w-fit">
        {TAB_ORDER.map((kind) => (
          <TabsTrigger key={kind} value={kind} className="min-h-10 sm:min-h-0">
            {texts.tabs[kind]}
          </TabsTrigger>
        ))}
      </TabsList>
      {TAB_ORDER.map((kind) => (
        <TabsContent key={kind} value={kind} keepMounted className="data-hidden:hidden">
          <SimulationPanel kind={kind} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
