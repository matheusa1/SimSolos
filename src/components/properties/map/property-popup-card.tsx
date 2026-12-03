"use client";

import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MapPopup } from "@/components/ui/map";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { PropertyMapItem } from "@/server/properties/property-map-repository";
import { popupAnchor } from "./model/geometry";
import { propertyPopup } from "./model/popup";
import { useEscapeToClose } from "./use-escape-to-close";
import { PropertyPopupDetails } from "./property-popup-details";

type PropertyPopupCardProps = { item: PropertyMapItem; onClose: () => void };

/** Popup of the selected property. Its button or Esc closes it; focus stays where the user was. */
export function PropertyPopupCard({ item, onClose }: PropertyPopupCardProps) {
  const [longitude, latitude] = popupAnchor(item);
  const popup = propertyPopup(item);
  const closeLabel = fillTemplate(ptBR.propertiesMap.popup.close, { name: popup.name });
  useEscapeToClose(onClose);
  return (
    <MapPopup longitude={longitude} latitude={latitude} closeOnClick={false} focusAfterOpen={false} className="w-60">
      <div role="group" aria-label={popup.name} className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 font-semibold wrap-anywhere">{popup.name}</p>
          <Button type="button" variant="ghost" size="icon-sm" onClick={onClose} aria-label={closeLabel}>
            <XIcon aria-hidden="true" />
          </Button>
        </div>
        <PropertyPopupDetails popup={popup} />
      </div>
    </MapPopup>
  );
}
