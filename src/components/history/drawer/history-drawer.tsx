"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { ptBR } from "@/i18n/pt-BR";
import { HistoryDrawerBody, type HistoryDrawerBodyProps } from "./history-drawer-body";

const texts = ptBR.history;

type HistoryDrawerProps = HistoryDrawerBodyProps & { isOpen: boolean; onClose: () => void };

export function HistoryDrawer({ isOpen, onClose, ...body }: HistoryDrawerProps) {
  const handleOpenChange = (open: boolean) => {
    if (!open) onClose();
  };
  return (
    <Drawer open={isOpen} onOpenChange={handleOpenChange} swipeDirection="right">
      <DrawerContent className="data-[swipe-axis=x]:w-[min(calc(100%-1rem),24rem)]">
        <DrawerHeader className="flex-row items-start justify-between gap-2 pb-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <DrawerTitle>{texts.title}</DrawerTitle>
            <DrawerDescription>{texts.description}</DrawerDescription>
          </div>
          <CloseButton />
        </DrawerHeader>
        <div className="flex-1 overflow-y-auto p-4 pt-0">
          <HistoryDrawerBody {...body} />
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function CloseButton() {
  return (
    <DrawerClose
      render={
        <Button variant="ghost" size="icon" aria-label={texts.close} className="size-10 shrink-0 md:size-8">
          <X aria-hidden="true" />
        </Button>
      }
    />
  );
}
